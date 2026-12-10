const MONTH_MAP = {
  jan: 0, january: 0,
  feb: 1, february: 1,
  mar: 2, march: 2,
  apr: 3, april: 3,
  may: 4,
  jun: 5, june: 5,
  jul: 6, july: 6,
  aug: 7, august: 7,
  sep: 8, sept: 8, september: 8,
  oct: 9, october: 9,
  nov: 10, november: 10,
  dec: 11, december: 11,
};

const DATE_REGEX =
  /\b(?:\d{4}[\/\-]\d{1,2}[\/\-]\d{1,2}|\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{2,4}|\d{1,2}(?:st|nd|rd|th)?\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*,?\s+\d{2,4}|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\s+\d{1,2}(?:st|nd|rd|th)?,?\s+\d{2,4})\b/gi;

const INSTRUCTIONS_START_REGEX = /^(?:instructions|note|important|n\.b\.)\s*[:\-]/i;
const SIGNATURE_STOP_REGEX =
  /^(?:copy\s+to\s*:|internal\s+exam\s+coordinators|hod\b|principal\b|vice\s+principal\b|director\b|sd\/-)/i;
const SECTION_RESUME_REGEX =
  /(?:\b(?:schedule|timetable|date\s*sheet)\b|part\s+[a-z]\s*:|practical\s*:|submission\s+schedule|\bdate\s*\|?\s*day\b)/i;
const LETTERHEAD_REGEX =
  /(?:institute|university|college|approved by|affiliated|accredited|sector|tel\.?\s*no|phone|website|www\.|http|email|e-mail|ref\.?\s*no|pin\s*[:\-]?\s*\d{6})/i;

/**
 * Parse various date formats into a valid JS Date (local midnight), or null.
 */
const parseToValidDate = (dateStr) => {
  if (!dateStr) return null;
  const clean = dateStr.replace(/(\d+)(?:st|nd|rd|th)/gi, "$1").replace(/,/g, "").trim();

  // YYYY-MM-DD or YYYY/MM/DD
  let m = clean.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})$/);
  if (m) {
    const year = Number(m[1]);
    const month = Number(m[2]) - 1;
    const day = Number(m[3]);
    const d = new Date(year, month, day);
    return d.getFullYear() === year && d.getMonth() === month && d.getDate() === day ? d : null;
  }

  // DD/MM/YYYY, DD-MM-YYYY, DD.MM.YYYY
  m = clean.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})$/);
  if (m) {
    const day = Number(m[1]);
    const month = Number(m[2]) - 1;
    const year = m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3]);
    const d = new Date(year, month, day);
    return d.getFullYear() === year && d.getMonth() === month && d.getDate() === day ? d : null;
  }

  // DD Mon YYYY
  m = clean.match(/^(\d{1,2})\s+([A-Za-z]+)\s+(\d{2,4})$/);
  if (m && MONTH_MAP[m[2].toLowerCase()] !== undefined) {
    const day = Number(m[1]);
    const month = MONTH_MAP[m[2].toLowerCase()];
    const year = m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3]);
    const d = new Date(year, month, day);
    return isNaN(d.getTime()) ? null : d;
  }

  // Mon DD YYYY
  m = clean.match(/^([A-Za-z]+)\s+(\d{1,2})\s+(\d{2,4})$/);
  if (m && MONTH_MAP[m[1].toLowerCase()] !== undefined) {
    const month = MONTH_MAP[m[1].toLowerCase()];
    const day = Number(m[2]);
    const year = m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3]);
    const d = new Date(year, month, day);
    return isNaN(d.getTime()) ? null : d;
  }

  const fallback = new Date(clean);
  return isNaN(fallback.getTime()) ? null : fallback;
};

/**
 * Match clock times and time ranges (e.g. "09:45-11:00", "10:00am to 12:00noon", "9 AM").
 */
const extractTimeFromLine = (line) => {
  const withoutDates = line.replace(DATE_REGEX, " ");
  const normalized = withoutDates.replace(/(\d{1,2}[:.]\d{2})\s*n[o0]{2}n/gi, "$1pm");
  const match = normalized.match(
    /\b(\d{1,2}(?:[:.]\d{2}\s*(?:AM|PM|am|pm|hrs)?|\s*(?:AM|PM|am|pm|hrs)))(?:\s*(?:-|–|—|to)\s*(\d{1,2}(?:[:.]\d{2}\s*(?:AM|PM|am|pm|hrs)?|\s*(?:AM|PM|am|pm|hrs))))?\b/
  );
  if (!match) return null;

  // Recover original matched slice if "noon" was normalized
  const rawMatch = withoutDates.match(
    /\b(\d{1,2}(?:[:.]\d{2}\s*(?:AM|PM|am|pm|hrs|noon|n00n)?|\s*(?:AM|PM|am|pm|hrs)))(?:\s*(?:-|–|—|to)\s*(\d{1,2}(?:[:.]\d{2}\s*(?:AM|PM|am|pm|hrs|noon|n00n)?|\s*(?:AM|PM|am|pm|hrs))))?\b/i
  );

  return {
    raw: (rawMatch ? rawMatch[0] : match[0]).trim(),
    startTime: match[1].trim(),
    endTime: match[2] ? match[2].trim() : "",
  };
};

/**
 * Classify document using weighted keyword + structural signals.
 */
const detectDocumentType = (lines, lowerText) => {
  const scores = {
    exam_timetable: 0,
    assignment: 0,
    event: 0,
    general_notice: 1,
  };

  let scheduleRowCount = 0;
  for (const line of lines) {
    if (SIGNATURE_STOP_REGEX.test(line)) break;
    if (line.match(DATE_REGEX) || extractTimeFromLine(line)) {
      scheduleRowCount++;
    }
  }
  if (scheduleRowCount >= 3) scores.exam_timetable += 4;
  else if (scheduleRowCount >= 2) scores.exam_timetable += 2;

  if (/\b(timetable|time\s*table|date\s*sheet|exam(?:ination)?\s+schedule)\b/i.test(lowerText)) {
    scores.exam_timetable += 5;
  }
  if (/\b(subject|course\s*code|paper\s*code|shift|session)\b/i.test(lowerText)) {
    scores.exam_timetable += 2;
  }

  if (/\b(assignment|submission|homework|lab\s*record|project\s*report)\b/i.test(lowerText)) {
    scores.assignment += 4;
  }
  if (/\b(deadline|last\s*date|submit\s*(?:on|by|before)|due\s*date)\b/i.test(lowerText)) {
    scores.assignment += 3;
  }

  if (/\b(workshop|seminar|webinar|hackathon|fest|symposium|guest\s*lecture|orientation|ceremony)\b/i.test(lowerText)) {
    scores.event += 5;
  }
  if (/\b(venue|auditorium|seminar\s*hall|register|chief\s*guest|speaker)\b/i.test(lowerText)) {
    scores.event += 2;
  }

  let bestType = "general_notice";
  let bestScore = 0;
  for (const [type, score] of Object.entries(scores)) {
    if (score > bestScore) {
      bestScore = score;
      bestType = type;
    }
  }
  return bestType;
};

/**
 * Pick the most relevant date (ignoring letterhead/ref issue dates).
 */
const extractPrimaryDate = (lines) => {
  const candidates = [];

  lines.forEach((line, index) => {
    const matches = line.match(DATE_REGEX);
    if (!matches) return;

    const isLetterheadDate =
      /\bref\.?\s*no\b/i.test(line) ||
      (index < 6 && /\bdated?\s*:/i.test(line));

    for (const raw of matches) {
      const parsed = parseToValidDate(raw);
      if (!parsed) continue;

      let score = 0;
      if (isLetterheadDate) {
        score -= 6;
      }
      if (/\b(held\s*on|scheduled\s*(?:on|for)|deadline|last\s*date|due\s*date|submit\s*by|commenc|starts?\s*from|event\s*date|exam\s*date)\b/i.test(line)) {
        score += 4;
      }
      if (extractTimeFromLine(line)) {
        score += 2;
      }

      candidates.push({ date: parsed, score, index });
    }
  });

  if (candidates.length === 0) return null;
  candidates.sort((a, b) => b.score - a.score || a.index - b.index);
  return candidates[0].date;
};

/**
 * Extract title from Subject/Re labels first, then headings, then first body line.
 */
const extractEventName = (lines) => {
  const subjectLine = lines.find((l) => /^(?:subject|sub|re|title)\s*[:\-]/i.test(l));
  if (subjectLine) {
    return subjectLine.replace(/^(?:subject|sub|re|title)\s*[:\-]\s*/i, "").substring(0, 120).trim();
  }

  const keywordLine = lines.find(
    (l) =>
      /(?:schedule|timetable|date\s*sheet|examination|workshop|seminar|assignment|submission|fest|circular)/i.test(l) &&
      !LETTERHEAD_REGEX.test(l) &&
      !/^(?:notice|ref\.?\s*no|dated?)\b/i.test(l)
  );
  if (keywordLine) return keywordLine.substring(0, 120);

  const bodyLine = lines.find(
    (l) => !LETTERHEAD_REGEX.test(l) && !/^(?:notice|ref\.?\s*no|dated?)\b/i.test(l)
  );
  return (bodyLine || lines[0] || "Academic Notice").substring(0, 120);
};

/**
 * Extract venue from explicit labels or inline prepositions.
 */
const extractVenue = (contentText, documentType) => {
  if (documentType === "exam_timetable") return "";

  const labeledMatch = contentText.match(
    /(?:venue|location|place|room\s*no\.?|hall)\s*[:\-]\s*([^\n\r.]+)/i
  );
  if (labeledMatch) return labeledMatch[1].trim();

  const inlineMatch = contentText.match(
    /\b(?:at|in)\s+(?:the\s+)?((?:main\s+)?(?:auditorium|seminar\s*hall|conference\s*room|lecture\s*hall|room\s*(?:no\.?\s*)?\w+|lab\s*\w+|block\s*[A-Z0-9]+)(?:\s*[,\-]?\s*[A-Za-z0-9\s]{0,25})?)/i
  );
  return inlineMatch ? inlineMatch[1].trim() : "";
};

/**
 * Extract timetable rows across one or more tables, skipping instruction blocks.
 */
const extractTimetable = (contentLines, primaryDate, defaultStartTime, defaultEndTime) => {
  const timetable = [];
  let lastSeenDate = primaryDate;
  let lastSeenTime = `${defaultStartTime}${defaultEndTime ? "-" + defaultEndTime : ""}`;
  let inInstructions = false;

  const cleanSubject = (str) =>
    str
      .replace(/\b(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|Mon|Tue|Wed|Thu|Fri|Sat|Sun)\b/gi, "")
      .replace(/\b(?:SAE\s*alone|SSL\s*\d+\s*\(?IC)\b/gi, "")
      .replace(/^\d{1,2}[.)]\s*/, "")
      .replace(/[|\[\]\-–—~=]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();

  const isHeaderOrNoise = (str) =>
    str.length <= 2 ||
    /^(?:sr\.?\s*no|s\.?\s*no|date|day|time|timing|subject|name\s*of\s*subject|course\s*(?:code|name)|paper|class|lab)\b/i.test(str) ||
    /name\s*of\s*subject/i.test(str) ||
    /^(?:ET|Aodun|Smee)$/i.test(str);

  for (let i = 0; i < contentLines.length; i++) {
    const line = contentLines[i];

    if (SIGNATURE_STOP_REGEX.test(line)) break;

    if (INSTRUCTIONS_START_REGEX.test(line)) {
      inInstructions = true;
      continue;
    }

    // Resume parsing if a new schedule/table section starts after instructions
    if (inInstructions) {
      if (!/^\d+[.)]/.test(line) && (SECTION_RESUME_REGEX.test(line) || line.match(DATE_REGEX))) {
        inInstructions = false;
      } else {
        continue;
      }
    }

    const lineDateMatches = line.match(DATE_REGEX);
    const lineTime = extractTimeFromLine(line);

    if (lineDateMatches) {
      const parsed = parseToValidDate(lineDateMatches[0]);
      if (parsed) lastSeenDate = parsed;
    }
    if (lineTime) {
      lastSeenTime = lineTime.raw;
    }

    if (lineTime || lineDateMatches) {
      let remainder = line;
      if (lineDateMatches) remainder = remainder.replace(lineDateMatches[0], "");
      if (lineTime) remainder = remainder.replace(lineTime.raw, "");

      let subjectText = cleanSubject(remainder);

      // Handle wrapped subject on the next line if current line only had date/time
      if (isHeaderOrNoise(subjectText) && i + 1 < contentLines.length) {
        const nextLine = contentLines[i + 1];
        if (
          !INSTRUCTIONS_START_REGEX.test(nextLine) &&
          !SIGNATURE_STOP_REGEX.test(nextLine) &&
          !SECTION_RESUME_REGEX.test(nextLine) &&
          !nextLine.match(DATE_REGEX) &&
          !extractTimeFromLine(nextLine)
        ) {
          const nextClean = cleanSubject(nextLine);
          if (!isHeaderOrNoise(nextClean)) {
            subjectText = nextClean;
            i++;
          }
        }
      }

      if (!isHeaderOrNoise(subjectText)) {
        timetable.push({
          subject: subjectText,
          examDate: lineDateMatches ? parseToValidDate(lineDateMatches[0]) || lastSeenDate : lastSeenDate,
          time: lineTime ? lineTime.raw : lastSeenTime,
        });
      }
    }
  }

  return timetable;
};

/**
 * Extract the instructions block, stopping before the next schedule section or signature.
 */
const extractInstructions = (lines, contentText) => {
  const startIdx = lines.findIndex((l) => INSTRUCTIONS_START_REGEX.test(l));
  if (startIdx === -1) {
    return contentText.substring(0, 400).trim();
  }

  const collected = [lines[startIdx]];
  for (let i = startIdx + 1; i < lines.length; i++) {
    const line = lines[i];
    if (
      SIGNATURE_STOP_REGEX.test(line) ||
      SECTION_RESUME_REGEX.test(line) ||
      line.match(DATE_REGEX)
    ) {
      break;
    }
    collected.push(line);
  }
  return collected.join("\n").substring(0, 600).trim();
};

const parseText = (rawText) => {
  if (!rawText || typeof rawText !== "string") {
    return {
      documentType: "unknown",
      eventName: "Academic Notice",
      primaryDate: null,
      startTime: "",
      endTime: "",
      venue: "",
      timetable: [],
      instructions: "",
    };
  }

  const text = rawText.replace(/\r\n/g, "\n").trim();
  const lowerText = text.toLowerCase();
  const lines = text
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 2);

  const contentLines = lines.filter((line) => !/^(?:ref\.?\s*no|dated?\s*:)/i.test(line));
  const contentText = contentLines.join("\n");

  const documentType = detectDocumentType(contentLines, lowerText);
  const eventName = extractEventName(lines);
  const primaryDate = extractPrimaryDate(lines);

  // Pick first time from the body (excluding letterhead)
  const firstTimeLine = contentLines.find((l) => !INSTRUCTIONS_START_REGEX.test(l) && extractTimeFromLine(l));
  const firstTime = firstTimeLine ? extractTimeFromLine(firstTimeLine) : null;
  const startTime = firstTime ? firstTime.startTime : "";
  const endTime = firstTime ? firstTime.endTime : "";

  const venue = extractVenue(contentText, documentType);

  const timetable =
    documentType === "exam_timetable"
      ? extractTimetable(contentLines, primaryDate, startTime, endTime)
      : [];

  const instructions = extractInstructions(lines, contentText);

  return {
    documentType,
    eventName,
    primaryDate,
    startTime,
    endTime,
    venue,
    timetable,
    instructions,
  };
};

module.exports = { parseText };
