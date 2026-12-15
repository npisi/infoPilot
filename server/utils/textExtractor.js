const Tesseract = require("tesseract.js");
const pdfParse = require("pdf-parse");
const mammoth = require("mammoth");
const sharp = require("sharp");
const fs = require("fs");

// Normalize & Clean Extracted Text
const cleanExtractedText = (raw) => {
  if (!raw || typeof raw !== "string") return "";

  return raw
    .replace(/\r\n?/g, "\n")
    .replace(/[|~=_]{2,}/g, " ")
    .replace(/[ \t]+/g, " ")
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 1 || /^\d$/.test(line))
    .join("\n");
};

// In-Memory Image Preprocessing for Tesseract OCR
const preprocessImage = async (filePath) => {
  const inputBuffer = await fs.promises.readFile(filePath);
  let pipeline = sharp(inputBuffer);
  const metadata = await pipeline.metadata();

  if (metadata.width && metadata.width < 1800) {
    pipeline = pipeline.resize({ width: 1800 });
  }

  return pipeline.grayscale().normalize().sharpen().png().toBuffer();
};

// Extract Text + Metadata (OCR Confidence & Scanned PDF Flag)
const extractDocumentContent = async (filePath, mimeType) => {
  try {
    if (mimeType.startsWith("image/")) {
      const preprocessedBuffer = await preprocessImage(filePath);
      const worker = await Tesseract.createWorker("eng");

      try {
        await worker.setParameters({ tessedit_pageseg_mode: "6" });
        const { data } = await worker.recognize(preprocessedBuffer);
        return {
          text: cleanExtractedText(data.text),
          confidence: typeof data.confidence === "number" ? data.confidence : null,
          isScannedPdf: false,
        };
      } finally {
        await worker.terminate();
      }
    }

    if (mimeType === "application/pdf") {
      const pdf = typeof pdfParse === "function" ? pdfParse : pdfParse.default;
      const dataBuffer = await fs.promises.readFile(filePath);
      const data = await pdf(dataBuffer);
      const cleanedText = cleanExtractedText(data.text);

      return {
        text: cleanedText,
        confidence: null,
        isScannedPdf: cleanedText.length < 30,
      };
    }

    if (
      mimeType ===
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
      mimeType === "application/msword"
    ) {
      const result = await mammoth.extractRawText({ path: filePath });
      return {
        text: cleanExtractedText(result.value),
        confidence: null,
        isScannedPdf: false,
      };
    }

    throw new Error("Unsupported file format for text extraction");
  } catch (err) {
    console.error("Text Extraction Error:", err.message);
    throw err;
  }
};

// Text-Only Wrapper
const extractTextFromFile = async (filePath, mimeType) => {
  const { text } = await extractDocumentContent(filePath, mimeType);
  return text;
};

module.exports = {
  extractTextFromFile,
  extractDocumentContent,
  cleanExtractedText,
};
