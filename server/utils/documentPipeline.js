const { extractDocumentContent, extractTextFromFile } = require("./textExtractor");
const { parseAcademicText } = require("./infoParser");

// Run OCR & AI Extraction on Uploaded File
const processDocumentFile = async (file, label = "Document") => {
  const hasCloudVisionKey = Boolean(
    process.env.OPENROUTER_API_KEY?.trim() || process.env.GEMINI_API_KEY?.trim()
  );

  let rawText = "";
  let parsed;

  if (file.mimetype.startsWith("image/") && hasCloudVisionKey) {
    parsed = await parseAcademicText("", {
      filePath: file.path,
      mimeType: file.mimetype,
    });

    if (parsed.usedFallback === true) {
      const fallbackText = await extractTextFromFile(file.path, file.mimetype);
      rawText = fallbackText;
      parsed.cleanedText = fallbackText;
      if (parsed.extractedDetails && !parsed.extractedDetails.instructions) {
        parsed.extractedDetails.instructions = fallbackText.trim().slice(0, 500);
      }
    }
  } else {
    const { text, confidence, isScannedPdf } = await extractDocumentContent(
      file.path,
      file.mimetype
    );
    rawText = text;

    if (confidence !== null) {
      console.log(`${label} OCR Confidence (${file.originalname}): ${confidence.toFixed(2)}%`);
    }
    if (isScannedPdf) {
      console.log(`${label} Scanned PDF (${file.originalname}): no selectable text layer.`);
    }

    parsed = await parseAcademicText(rawText, {
      filePath: file.path,
      mimeType: file.mimetype,
      confidence,
      isScannedPdf,
    });
  }

  return {
    extractedText: (parsed.cleanedText || rawText).trim(),
    extractedDetails: parsed.extractedDetails,
  };
};

module.exports = { processDocumentFile };
