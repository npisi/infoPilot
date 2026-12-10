const Notice = require("../model/noticeSchema");
const { extractTextFromFile} = require('../utils/textExtractor')
const { parseText } = require("../utils/infoParser");

const uploadNotice = async (req, res) => {
  try {
    //checking if multer caught the file or not
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please upload a valid document (Image, PDF, or Word file).",
      });
    }

    const rawText = await extractTextFromFile(req.file.path, req.file.mimetype);
    const structuredData = parseText(rawText);

    const newNotice = await Notice.create({
      title: req.body.title || req.file.originalname,
      originalFileName: req.file.originalname,
      filePath: req.file.path,
      uploadedBy: req.user._id,
      extractedText : rawText.trim(),
      category: req.body.category || "General",
      extractedDetails: structuredData,
      status: "pending review",

    });

    res.status(201).json({
      success: true,
      message: "File uploaded successfully and queued for extraction.",
      notice: newNotice,
    });
  } catch (error) {
    console.error("Upload Error:", error.message);
    res.status(500).json({
      success: false,
      message: error.message || "Server error during file upload.",
    });
  }
};

module.exports = {uploadNotice};
