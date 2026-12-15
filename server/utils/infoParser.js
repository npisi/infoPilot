const fs = require("fs");
const sharp = require("sharp");

const ALLOWED_DOCUMENT_TYPES = [
  "event",
  "exam_timetable",
  "assignment",
  "general_notice",
  "unknown",
];

const GEMINI_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-3.6-flash",
  "gemini-3.8-flash",
];

// Compress Image for Multimodal Vision APIs
const prepareVisionImageBase64 = async (filePath) => {
  const buffer = await sharp(filePath)
    .rotate()
    .resize({ width: 1024, withoutEnlargement: true })
    .jpeg({ quality: 80 })
    .toBuffer();
  return { base64: buffer.toString("base64"), mimeType: "image/jpeg" };
};

// Date Validation & UTC Normalization
const sanitizeDate = (value) => {
  if (!value || typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;

  const isoMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]) - 1;
    const day = Number(isoMatch[3]);
    const d = new Date(Date.UTC(year, month, day));
    return d.getUTCFullYear() === year &&
      d.getUTCMonth() === month &&
      d.getUTCDate() === day
      ? d
      : null;
  }

  const parsed = new Date(trimmed);
  return !isNaN(parsed.getTime()) ? parsed : null;
};

// Lightweight Fallback When Cloud AI Fails
const buildFallbackResponse = (rawText) => ({
  usedFallback: true,
  cleanedText: rawText || "",
  extractedDetails: {
    documentType: "unknown",
    eventName: "Academic Notice",
    primaryDate: null,
    startTime: "",
    endTime: "",
    venue: "",
    timetable: [],
    instructions: (rawText || "").trim().slice(0, 500),
  },
});

// Normalize AI JSON Output to Notice Schema
const normalizeParsedResult = (parsed, rawText) => {
  const documentType = ALLOWED_DOCUMENT_TYPES.includes(parsed?.documentType)
    ? parsed.documentType
    : "unknown";

  return {
    usedFallback: false,
    cleanedText:
      typeof parsed?.cleanedText === "string" && parsed.cleanedText.trim()
        ? parsed.cleanedText.trim()
        : rawText || "",
    extractedDetails: {
      documentType,
      eventName:
        typeof parsed?.eventName === "string" && parsed.eventName.trim()
          ? parsed.eventName.trim().substring(0, 150)
          : "Academic Notice",
      primaryDate: sanitizeDate(parsed?.primaryDate),
      startTime: typeof parsed?.startTime === "string" ? parsed.startTime.trim() : "",
      endTime: typeof parsed?.endTime === "string" ? parsed.endTime.trim() : "",
      venue: typeof parsed?.venue === "string" ? parsed.venue.trim() : "",
      timetable: Array.isArray(parsed?.timetable)
        ? parsed.timetable.map((row) => ({
            subject: typeof row?.subject === "string" ? row.subject.trim() : "",
            examDate: sanitizeDate(row?.examDate),
            time: typeof row?.time === "string" ? row.time.trim() : "",
          }))
        : [],
      instructions:
        typeof parsed?.instructions === "string" ? parsed.instructions.trim() : "",
    },
  };
};

// Shared Extraction Prompt
const buildPrompt = (rawText, strictJsonKeys = false) => {
  const jsonInstruction = strictJsonKeys
    ? `\nReturn ONLY a valid JSON object (no markdown, no explanation) with these exact keys:
{
  "cleanedText": "string",
  "documentType": "event | exam_timetable | assignment | general_notice | unknown",
  "eventName": "string",
  "primaryDate": "YYYY-MM-DD or null",
  "startTime": "string",
  "endTime": "string",
  "venue": "string",
  "timetable": [{ "subject": "string", "examDate": "YYYY-MM-DD or null", "time": "string" }],
  "instructions": "string"
}\n`
    : "";

  return `You are an expert academic document parser for a college notice management system.
Extract structured details from the provided academic notice, circular, assignment, event flyer, or exam timetable.

Rules:
- Populate cleanedText with a faithful, clean transcription of the notice text (fixing obvious OCR character errors like "2020-27" -> "2026-27" or "91272026" -> "9/12/2026" when an image or scanned PDF is attached, while preserving all headings, instructions, and table rows).
- Ignore college letterhead, trust name, address, phone numbers, email, website, and Ref. No. lines when determining eventName and primaryDate.
- Never use the notice issue/letterhead date as primaryDate; use the main event date, submission deadline, or first exam date (YYYY-MM-DD), or null if no actionable date exists.
- Reconstruct vertically merged table cells: if one date cell spans multiple subjects in a timetable, assign that examDate (YYYY-MM-DD) to every subject sharing that row/group.
- Include both main theory exam rows and any secondary practical, viva, journal, or mini-project schedule rows on the same notice in timetable[].
- Clean up minor OCR typos in subject names and time ranges (e.g. "10:00amto" -> "10:00 AM - 12:00 PM", "12:00n00n" -> "12:00 PM") without inventing missing subjects or dates.
- Work generically for any academic circular, timetable, assignment, or event format.
- Provide a clean, readable summary or bullet text of important instructions/rules in instructions ("" if none).
${jsonInstruction}
Extracted Text:
${rawText && rawText.trim() ? rawText : "(No text extracted; inspect the attached document directly.)"}`;
};

const stripCodeFences = (text) => {
  if (typeof text !== "string") return "";
  return text
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
};

// Secondary AI Tier: OpenRouter Vision/JSON
const parseWithOpenRouter = async (rawText, options, apiKey) => {
  const content = [{ type: "text", text: buildPrompt(rawText, true) }];

  if (
    options.filePath &&
    options.mimeType?.startsWith("image/") &&
    fs.existsSync(options.filePath)
  ) {
    const { base64, mimeType } = await prepareVisionImageBase64(options.filePath);
    content.push({
      type: "image_url",
      image_url: { url: `data:${mimeType};base64,${base64}` },
    });
  }

  const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    signal: AbortSignal.timeout(12000),
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "openrouter/free",
      provider: { sort: "latency" },
      reasoning: { effort: "minimal" },
      max_tokens: 1500,
      response_format: { type: "json_object" },
      messages: [{ role: "user", content }],
    }),
  });

  if (!res.ok) {
    const errBody = await res.text();
    throw new Error(`OpenRouter HTTP ${res.status}: ${errBody.slice(0, 200)}`);
  }

  const data = await res.json();
  const rawContent = data?.choices?.[0]?.message?.content;
  if (!rawContent) {
    throw new Error("OpenRouter returned empty content");
  }

  const parsed = JSON.parse(stripCodeFences(rawContent));
  return normalizeParsedResult(parsed, rawText);
};

// Primary AI Tier: Direct Gemini Multi-Model Failover
const parseWithGemini = async (rawText, options, apiKey) => {
  const { GoogleGenAI, Type } = require("@google/genai");
  const ai = new GoogleGenAI({ apiKey });

  const responseSchema = {
    type: Type.OBJECT,
    properties: {
      cleanedText: { type: Type.STRING },
      documentType: { type: Type.STRING, enum: ALLOWED_DOCUMENT_TYPES },
      eventName: { type: Type.STRING },
      primaryDate: { type: Type.STRING, nullable: true },
      startTime: { type: Type.STRING },
      endTime: { type: Type.STRING },
      venue: { type: Type.STRING },
      timetable: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            subject: { type: Type.STRING },
            examDate: { type: Type.STRING, nullable: true },
            time: { type: Type.STRING },
          },
          required: ["subject", "examDate", "time"],
        },
      },
      instructions: { type: Type.STRING },
    },
    required: [
      "cleanedText",
      "documentType",
      "eventName",
      "primaryDate",
      "startTime",
      "endTime",
      "venue",
      "timetable",
      "instructions",
    ],
  };

  const contents = [buildPrompt(rawText, false)];
  const shouldAttachFile =
    options.filePath &&
    options.mimeType &&
    (options.mimeType.startsWith("image/") || options.isScannedPdf === true);

  if (shouldAttachFile && fs.existsSync(options.filePath)) {
    if (options.mimeType.startsWith("image/")) {
      const { base64, mimeType } = await prepareVisionImageBase64(options.filePath);
      contents.push({
        inlineData: { data: base64, mimeType },
      });
    } else {
      contents.push({
        inlineData: {
          data: fs.readFileSync(options.filePath).toString("base64"),
          mimeType: options.mimeType,
        },
      });
    }
  }

  let lastError;
  for (const model of GEMINI_MODELS) {
    let timeoutId;
    const timeoutPromise = new Promise((_, reject) => {
      timeoutId = setTimeout(
        () => reject(new Error(`Gemini (${model}) timed out after 8000ms`)),
        8000
      );
    });

    try {
      const response = await Promise.race([
        ai.models.generateContent({
          model,
          contents,
          config: {
            responseMimeType: "application/json",
            responseSchema,
          },
        }),
        timeoutPromise,
      ]);

      const parsed = JSON.parse(response.text);
      return normalizeParsedResult(parsed, rawText);
    } catch (err) {
      lastError = err;
      console.warn(`Gemini (${model}) failed: ${err.message} — trying next model`);
    } finally {
      clearTimeout(timeoutId);
    }
  }

  throw lastError || new Error("All Gemini models failed");
};

// Main Academic Text & Vision Parser
const parseAcademicText = async (rawText, options = {}) => {
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const openRouterKey = process.env.OPENROUTER_API_KEY?.trim();

  if (geminiKey) {
    try {
      return await parseWithGemini(rawText, options, geminiKey);
    } catch (err) {
      console.error("Gemini Parser Error — falling back to OpenRouter:", err.message);
    }
  }

  if (openRouterKey) {
    try {
      return await parseWithOpenRouter(rawText, options, openRouterKey);
    } catch (err) {
      console.error("OpenRouter Parser Error — using fallback response:", err.message);
    }
  } else if (!geminiKey) {
    console.warn("No GEMINI_API_KEY or OPENROUTER_API_KEY set — using fallback response");
  }

  return buildFallbackResponse(rawText);
};

module.exports = { parseAcademicText };
