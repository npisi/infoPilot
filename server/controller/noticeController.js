const mongoose = require("mongoose");
const Notice = require("../model/noticeSchema");
const { extractDocumentContent, extractTextFromFile } = require("../utils/textExtractor");
const { parseAcademicText } = require("../utils/infoParser");

const uploadNotice = async (req, res) => {
  try {
    //checking if multer caught the file or not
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
        console.log(`OCR Confidence (${req.file.originalname}): ${confidence.toFixed(2)}%`);
      }
      if (isScannedPdf) {
        console.log(`Scanned PDF detected (${req.file.originalname}): no selectable text layer.`);
      }

      parsed = await parseAcademicText(rawText, {
        filePath: req.file.path,
        mimeType: req.file.mimetype,
        confidence,
        isScannedPdf,
      });
    }

    const newNotice = await Notice.create({
      title: req.body.title || req.file.originalname,
      originalFileName: req.file.originalname,
      filePath: req.file.path,
      uploadedBy: req.user._id,
      extractedText: (parsed.cleanedText || rawText).trim(),
      category: req.body.category || "General",
      department: req.body.department || req.user.department || "",
      extractedDetails: parsed.extractedDetails,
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

    if (req.user.role === "student") {
      if (notice.status !== "published") {
        return res.status(403).json({
          success: false,
          message: "Access denied: this notice is not published yet.",
        });
      }

      const noticeDept = notice.department || notice.uploadedBy?.department || "";
      if (req.user.department && noticeDept !== req.user.department) {
        return res.status(403).json({
          success: false,
          message: "Access denied: this notice belongs to another department.",
        });
      }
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
    const filter = {};

    if (req.user.role === "student") {
      filter.status = "published";
    }
    if (req.query.category && req.query.category !== "All") {
      filter.category = req.query.category;
    }
    if (req.query.type && req.query.type !== "all") {
      filter["extractedDetails.documentType"] = req.query.type;
    }

    let notices = await Notice.find(filter)
      .sort({ createdAt: -1 })
      .populate("uploadedBy", "fullName emailId department");

    if (req.user.role === "student" && req.user.department) {
      notices = notices.filter(
        (n) => (n.department || n.uploadedBy?.department || "") === req.user.department
      );
    }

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

const deleteNotice = async (req, res) => {
  try {
    const noticeId = req.params.id;
    const userRole = req.user.role;

    if (userRole !== "admin" && userRole !== "faculty") {
      return res.status(403).json({
        success: false,
        message: "Unauthorized: Only faculty or admins can delete notices.",
      });
    }
  
  if (!mongoose.Types.ObjectId.isValid(noticeId)) {
    return res.status(400).json({
      success: false,
      message: "Invalid notice ID.",
    });
  }

  const deletedNotice = await Notice.findByIdAndDelete(noticeId);

  if (!deletedNotice) {
    return res.status(404).json({
      success: false,
      message: "Notice not found.",
    });
  }

  return res.status(200).json({
    success: true,
    message: "Notice deleted successfully.",
  });
} catch (error) {
  console.error("Delete Notice Error:", error.message);
  return res.status(500).json({
    success: false,
    message: error.message || "Server error while deleting notice.",
  });
}
};

module.exports = { uploadNotice, getNotice, getAllNotices, updateNotice, deleteNotice };
