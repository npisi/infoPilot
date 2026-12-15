const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");
const PersonalDoc = require("../model/personalDocSchema");
const { extractDocumentContent, extractTextFromFile } = require("../utils/textExtractor");
const { parseAcademicText } = require("../utils/infoParser");

const uploadPersonalDoc = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please upload a valid document (Image, PDF, or Word file).",
      });
    }

    const hasCloudVisionKey = Boolean(
      process.env.OPENROUTER_API_KEY?.trim() || process.env.GEMINI_API_KEY?.trim()
    );

    let rawText = "";
    let parsed;

    if (req.file.mimetype.startsWith("image/") && hasCloudVisionKey) {
      parsed = await parseAcademicText("", {
        filePath: req.file.path,
        mimeType: req.file.mimetype,
      });

      if (parsed.usedFallback === true) {
        const fallbackText = await extractTextFromFile(req.file.path, req.file.mimetype);
        rawText = fallbackText;
        parsed.cleanedText = fallbackText;
        if (parsed.extractedDetails && !parsed.extractedDetails.instructions) {
          parsed.extractedDetails.instructions = fallbackText.trim().slice(0, 500);
        }
      }
    } else {
      const {
        text,
        confidence,
        isScannedPdf,
      } = await extractDocumentContent(req.file.path, req.file.mimetype);

      rawText = text;

      if (confidence !== null) {
        console.log(`Personal OCR Confidence (${req.file.originalname}): ${confidence.toFixed(2)}%`);
      }
      if (isScannedPdf) {
        console.log(`Personal Scanned PDF detected (${req.file.originalname}): no selectable text layer.`);
      }

      parsed = await parseAcademicText(rawText, {
        filePath: req.file.path,
        mimeType: req.file.mimetype,
        confidence,
        isScannedPdf,
      });
    }

    const doc = await PersonalDoc.create({
      userId: req.user._id,
      title: req.body.title || req.file.originalname,
      originalFileName: req.file.originalname,
      filePath: req.file.path,
      category: req.body.category || "Personal",
      extractedText: (parsed.cleanedText || rawText).trim(),
      extractedDetails: parsed.extractedDetails,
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

const getPersonalDocs = async (req, res) => {
  try {
    const docs = await PersonalDoc.find({ userId: req.user._id }).sort({
      createdAt: -1,
    });

    return res.status(200).json({
      success: true,
      docs,
    });
  } catch (error) {
    console.error("Get Personal Docs Error:", error.message);
    return res.status(500).json({
      success: false,
      message: error.message || "Server error while fetching personal documents.",
    });
  }
};

const updatePersonalDoc = async (req, res) => {
  try {
    const docId = req.params.id;
    if (!mongoose.Types.ObjectId.isValid(docId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid document ID.",
      });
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
      return res.status(404).json({
        success: false,
        message: "Personal document not found.",
      });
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

const deletePersonalDoc = async (req, res) => {
  try {
    const docId = req.params.id;
    if (!mongoose.Types.ObjectId.isValid(docId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid document ID.",
      });
    }

    const deletedDoc = await PersonalDoc.findOneAndDelete({
      _id: docId,
      userId: req.user._id,
    });

    if (!deletedDoc) {
      return res.status(404).json({
        success: false,
        message: "Personal document not found.",
      });
    }

    if (deletedDoc.filePath && fs.existsSync(deletedDoc.filePath)) {
      fs.promises.unlink(deletedDoc.filePath).catch(() => {});
    }

    return res.status(200).json({
      success: true,
      message: "Personal document deleted.",
    });
  } catch (error) {
    console.error("Delete Personal Doc Error:", error.message);
    return res.status(500).json({
      success: false,
      message: error.message || "Server error while deleting personal document.",
    });
  }
};

const getPersonalDocFile = async (req, res) => {
  try {
    const docId = req.params.id;
    if (!mongoose.Types.ObjectId.isValid(docId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid document ID.",
      });
    }

    const doc = await PersonalDoc.findOne({
      _id: docId,
      userId: req.user._id,
    });

    if (!doc) {
      return res.status(404).json({
        success: false,
        message: "Personal document not found.",
      });
    }

    const resolvedPath = path.resolve(doc.filePath);
    if (!fs.existsSync(resolvedPath)) {
      return res.status(404).json({
        success: false,
        message: "Original file not found on server.",
      });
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

module.exports = {
  uploadPersonalDoc,
  getPersonalDocs,
  updatePersonalDoc,
  deletePersonalDoc,
  getPersonalDocFile,
};
