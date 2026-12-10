const Tesseract = require("tesseract.js");
const pdfParse = require("pdf-parse");
const mammoth = require("mammoth");
const fs = require("fs");

const cleanExtractedText = (raw) => {
  return raw
    .replace(/\r\n/g, '\n')
    .replace(/[|~=_]{2,}/g, ' ')         // Remove repeated table/OCR border artifacts
    .replace(/[ \t]+/g, ' ')             // Collapse multiple spaces into one
    .split('\n')
    .map(line => line.trim())
    .filter(line => line.length > 1)     // Drop stray single-character OCR noise lines
    .join('\n');
};

const extractTextFromFile = async (filePath, mimeType) => {
  try {
    if (mimeType.startsWith("image/")) {
      const {
        data: { text },
      } = await Tesseract.recognize(filePath, "eng");
      return cleanExtractedText(text);
    }

    if (mimeType === "application/pdf") {
      const dataBuffer = fs.readFileSync(filePath);
      const data = await pdfParse(dataBuffer);
      return cleanExtractedText(data.text);
    }

    if (
      mimeType ===
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
      mimeType === "application/msword"
    ) {
      const result = await mammoth.extractRawText({ path: filePath });
      return cleanExtractedText(result.value);
    }

    throw new Error("Unsupported file format for text extraction");
  } catch (err) {
    console.error("Text Extraction Error:", err.message);
    throw err;
  }
};

module.exports = { extractTextFromFile };
