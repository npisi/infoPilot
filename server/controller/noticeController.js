const mongoose = require("mongoose");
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
      status: req.body.status || "pending review",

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

const getNotice = async (req, res) => {
  try {
    const noticeId = req.params.id;

    if (!mongoose.Types.ObjectId.isValid(noticeId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid notice ID.",
      });
    }

    const notice = await Notice.findById(noticeId).populate(
      "uploadedBy",
      "fullName emailId department"
    );

    if (!notice) {
      return res.status(404).json({
        success: false,
        message: "Notice not found.",
      });
    }

    return res.status(200).json({
      success: true,
      notice,
    });
  } catch (error) {
    console.error("Get Notice Error:", error.message);
    return res.status(500).json({
      success: false,
      message: error.message || "Server error while fetching notice.",
    });
  }
};

const getAllNotices = async (req, res) => {
  try {
    const notices = await Notice.find()
      .sort({ createdAt: -1 })
      .populate("uploadedBy", "fullName emailId department");

    return res.status(200).json({
      success: true,
      notices,
    });
  } catch (error) {
    console.error("Get All Notices Error:", error.message);
    return res.status(500).json({
      success: false,
      message: error.message || "Server error while fetching notices.",
    });
  }
};

const updateNotice = async (req, res) => {
  try {
    const noticeId = req.params.id;

    if (!mongoose.Types.ObjectId.isValid(noticeId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid notice ID.",
      });
    }

    const { title, category, status, extractedText, extractedDetails } = req.body;
    const updateData = {};
    if (title !== undefined) updateData.title = title;
    if (category !== undefined) updateData.category = category;
    if (status !== undefined) updateData.status = status;
    if (extractedText !== undefined) updateData.extractedText = extractedText;
    if (extractedDetails !== undefined) updateData.extractedDetails = extractedDetails;

    const updatedNotice = await Notice.findByIdAndUpdate(
      noticeId,
      updateData,
      { new: true, runValidators: true }
    );

    if (!updatedNotice) {
      return res.status(404).json({
        success: false,
        message: "Notice not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Notice updated successfully.",
      notice: updatedNotice,
    });
  } catch (error) {
    console.error("Update Notice Error:", error.message);
    return res.status(500).json({
      success: false,
      message: error.message || "Server error while updating notice.",
    });
  }
};

module.exports = { uploadNotice, getNotice, getAllNotices, updateNotice };
