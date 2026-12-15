const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");
const PersonalDoc = require("../model/personalDocSchema");
const { processDocumentFile } = require("../utils/documentPipeline");

// 1. Upload & Extract Personal Document
const uploadPersonalDoc = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please upload a valid document (Image, PDF, or Word file).",
      });
    }

    const { extractedText, extractedDetails } = await processDocumentFile(req.file, "Personal");

    const doc = await PersonalDoc.create({
      userId: req.user._id,
      title: req.body.title || req.file.originalname,
      originalFileName: req.file.originalname,
      filePath: req.file.path,
      category: req.body.category || "Personal",
      extractedText,
      extractedDetails,
      reminderEnabled:
        req.body.reminderEnabled !== undefined
          ? req.body.reminderEnabled === "true" || req.body.reminderEnabled === true
          : true,
    });

    return res.status(201).json({
      success: true,
      message: "Personal document uploaded and extracted.",
      doc,
    });
  } catch (error) {
    console.error("Personal Upload Error:", error.message);
    return res.status(500).json({
      success: false,
      message: error.message || "Server error during personal document upload.",
    });
  }
};

// 2. List Student's Personal Documents
const getPersonalDocs = async (req, res) => {
  try {
    const docs = await PersonalDoc.find({ userId: req.user._id }).sort({ createdAt: -1 });
    return res.status(200).json({ success: true, docs });
  } catch (error) {
    console.error("Get Personal Docs Error:", error.message);
    return res.status(500).json({
      success: false,
      message: error.message || "Server error while fetching personal documents.",
    });
  }
};

// 3. Stream Original Personal File
const getPersonalDocFile = async (req, res) => {
  try {
    const docId = req.params.id;
    if (!mongoose.Types.ObjectId.isValid(docId)) {
      return res.status(400).json({ success: false, message: "Invalid document ID." });
    }

    const doc = await PersonalDoc.findOne({ _id: docId, userId: req.user._id });
    if (!doc) {
      return res.status(404).json({ success: false, message: "Personal document not found." });
    }

    const resolvedPath = path.resolve(doc.filePath);
    if (!fs.existsSync(resolvedPath)) {
      return res.status(404).json({ success: false, message: "Original file not found on server." });
    }

    return res.sendFile(resolvedPath);
  } catch (error) {
    console.error("Get Personal File Error:", error.message);
    return res.status(500).json({
      success: false,
      message: error.message || "Server error while streaming file.",
    });
  }
};

// 4. Update Personal Document (e.g. Reminder Toggle)
const updatePersonalDoc = async (req, res) => {
  try {
    const docId = req.params.id;
    if (!mongoose.Types.ObjectId.isValid(docId)) {
      return res.status(400).json({ success: false, message: "Invalid document ID." });
    }

    const { title, category, reminderEnabled, extractedDetails } = req.body;
    const updateData = {};
    if (title !== undefined) updateData.title = title;
    if (category !== undefined) updateData.category = category;
    if (reminderEnabled !== undefined) updateData.reminderEnabled = Boolean(reminderEnabled);
    if (extractedDetails !== undefined) updateData.extractedDetails = extractedDetails;

    const updatedDoc = await PersonalDoc.findOneAndUpdate(
      { _id: docId, userId: req.user._id },
      updateData,
      { new: true, runValidators: true }
    );
    if (!updatedDoc) {
      return res.status(404).json({ success: false, message: "Personal document not found." });
    }

    return res.status(200).json({
      success: true,
      message: "Personal document updated.",
      doc: updatedDoc,
    });
  } catch (error) {
    console.error("Update Personal Doc Error:", error.message);
    return res.status(500).json({
      success: false,
      message: error.message || "Server error while updating personal document.",
    });
  }
};

// 5. Delete Personal Document & File
const deletePersonalDoc = async (req, res) => {
  try {
    const docId = req.params.id;
    if (!mongoose.Types.ObjectId.isValid(docId)) {
      return res.status(400).json({ success: false, message: "Invalid document ID." });
    }

    const deletedDoc = await PersonalDoc.findOneAndDelete({ _id: docId, userId: req.user._id });
    if (!deletedDoc) {
      return res.status(404).json({ success: false, message: "Personal document not found." });
    }

    if (deletedDoc.filePath && fs.existsSync(deletedDoc.filePath)) {
      fs.promises.unlink(deletedDoc.filePath).catch(() => {});
    }

    return res.status(200).json({ success: true, message: "Personal document deleted." });
  } catch (error) {
    console.error("Delete Personal Doc Error:", error.message);
    return res.status(500).json({
      success: false,
      message: error.message || "Server error while deleting personal document.",
    });
  }
};

module.exports = {
  uploadPersonalDoc,
  getPersonalDocs,
  getPersonalDocFile,
  updatePersonalDoc,
  deletePersonalDoc,
};
