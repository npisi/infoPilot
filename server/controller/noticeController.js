const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");
const Notice = require("../model/noticeSchema");
const User = require("../model/userSchema");
const { processDocumentFile } = require("../utils/documentPipeline");
const { sendEmail } = require("../utils/emailService");

// 1. Upload & Extract Official Notice
const uploadNotice = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please upload a valid document (Image, PDF, or Word file).",
      });
    }

    const { extractedText, extractedDetails } = await processDocumentFile(req.file, "Notice");

    const newNotice = await Notice.create({
      title: req.body.title || req.file.originalname,
      originalFileName: req.file.originalname,
      filePath: req.file.path,
      uploadedBy: req.user._id,
      extractedText,
      category: req.body.category || "General",
      department: req.body.department || req.user.department || "",
      extractedDetails,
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

// 2. List Notices (Scoped to Department & Published for Students)
const getAllNotices = async (req, res) => {
  try {
    const filter = {};
    if (req.user.role === "student") filter.status = "published";
    if (req.query.category && req.query.category !== "All") filter.category = req.query.category;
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

    return res.status(200).json({ success: true, notices });
  } catch (error) {
    console.error("Get All Notices Error:", error.message);
    return res.status(500).json({
      success: false,
      message: error.message || "Server error while fetching notices.",
    });
  }
};

// 3. Get Single Notice
const getNotice = async (req, res) => {
  try {
    const noticeId = req.params.id;
    if (!mongoose.Types.ObjectId.isValid(noticeId)) {
      return res.status(400).json({ success: false, message: "Invalid notice ID." });
    }

    const notice = await Notice.findById(noticeId).populate(
      "uploadedBy",
      "fullName emailId department"
    );
    if (!notice) {
      return res.status(404).json({ success: false, message: "Notice not found." });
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

    return res.status(200).json({ success: true, notice });
  } catch (error) {
    console.error("Get Notice Error:", error.message);
    return res.status(500).json({
      success: false,
      message: error.message || "Server error while fetching notice.",
    });
  }
};

// 4. Stream Original Notice File
const getNoticeFile = async (req, res) => {
  try {
    const noticeId = req.params.id;
    if (!mongoose.Types.ObjectId.isValid(noticeId)) {
      return res.status(400).json({ success: false, message: "Invalid notice ID." });
    }

    const notice = await Notice.findById(noticeId).populate("uploadedBy", "department");
    if (!notice) {
      return res.status(404).json({ success: false, message: "Notice not found." });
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

    const resolvedPath = path.resolve(notice.filePath);
    if (!fs.existsSync(resolvedPath)) {
      return res.status(404).json({ success: false, message: "Original file not found on server." });
    }

    return res.sendFile(resolvedPath);
  } catch (error) {
    console.error("Get Notice File Error:", error.message);
    return res.status(500).json({
      success: false,
      message: error.message || "Server error while streaming file.",
    });
  }
};

// 5. Update Notice & Notify Students on Publish
const updateNotice = async (req, res) => {
  try {
    const noticeId = req.params.id;
    if (!mongoose.Types.ObjectId.isValid(noticeId)) {
      return res.status(400).json({ success: false, message: "Invalid notice ID." });
    }

    const { title, category, status, extractedText, extractedDetails } = req.body;
    const updateData = {};
    if (title !== undefined) updateData.title = title;
    if (category !== undefined) updateData.category = category;
    if (status !== undefined) updateData.status = status;
    if (extractedText !== undefined) updateData.extractedText = extractedText;
    if (extractedDetails !== undefined) updateData.extractedDetails = extractedDetails;

    const updatedNotice = await Notice.findByIdAndUpdate(noticeId, updateData, {
      new: true,
      runValidators: true,
    });
    if (!updatedNotice) {
      return res.status(404).json({ success: false, message: "Notice not found." });
    }

    // Send publish email alert once per notice
    if (updatedNotice.status === "published" && !updatedNotice.publishEmailSent) {
      const studentFilter = { role: "student" };
      if (updatedNotice.department) studentFilter.department = updatedNotice.department;

      const students = await User.find(studentFilter).select("emailId");
      const emails = students.map((s) => s.emailId).filter(Boolean);

      if (emails.length > 0) {
        const d = updatedNotice.extractedDetails || {};
        const dateText = d.primaryDate
          ? new Date(d.primaryDate).toDateString()
          : "Check Student Dashboard";

        const sent = await sendEmail({
          bcc: emails,
          subject: `New Notice: ${d.eventName || updatedNotice.title}`,
          html: `
            <h2>${d.eventName || updatedNotice.title}</h2>
            <p><strong>Category:</strong> ${updatedNotice.category}</p>
            <p><strong>Date:</strong> ${dateText}</p>
            ${d.venue ? `<p><strong>Venue:</strong> ${d.venue}</p>` : ""}
            ${d.instructions ? `<p><strong>Instructions:</strong> ${d.instructions}</p>` : ""}
            <p>Log in to your InfoPilot Student Dashboard to view full details and sync to Google Calendar.</p>
          `,
        });

        if (sent) {
          updatedNotice.publishEmailSent = true;
          await updatedNotice.save();
        }
      }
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

// 6. Delete Notice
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
      return res.status(400).json({ success: false, message: "Invalid notice ID." });
    }

    const deletedNotice = await Notice.findByIdAndDelete(noticeId);
    if (!deletedNotice) {
      return res.status(404).json({ success: false, message: "Notice not found." });
    }

    return res.status(200).json({ success: true, message: "Notice deleted successfully." });
  } catch (error) {
    console.error("Delete Notice Error:", error.message);
    return res.status(500).json({
      success: false,
      message: error.message || "Server error while deleting notice.",
    });
  }
};

// 7. Generate Department Analytics & Student Roster Report
const getNoticeReport = async (req, res) => {
  try {
    const isFacultyScoped = req.user.role === "faculty" && Boolean(req.user.department);
    const noticeFilter = isFacultyScoped ? { department: req.user.department } : {};
    const studentFilter = isFacultyScoped
      ? { role: "student", department: req.user.department }
      : { role: "student" };

    const [notices, students] = await Promise.all([
      Notice.find(noticeFilter)
        .sort({ createdAt: -1 })
        .populate("uploadedBy", "fullName emailId department"),
      User.find(studentFilter)
        .select("fullName emailId collegeId department createdAt")
        .sort({ createdAt: -1 }),
    ]);

    const byType = { exam_timetable: 0, assignment: 0, event: 0, general_notice: 0 };
    let published = 0;
    let pendingReview = 0;
    let rejected = 0;
    let publishEmailsSent = 0;
    let deadlineRemindersSent = 0;

    for (const n of notices) {
      if (n.status === "published") published++;
      else if (n.status === "pending review") pendingReview++;
      else if (n.status === "rejected") rejected++;

      if (n.publishEmailSent) publishEmailsSent++;
      if (n.deadlineReminderSent) deadlineRemindersSent++;

      const docType = n.extractedDetails?.documentType;
      if (byType[docType] !== undefined) byType[docType]++;
    }

    return res.status(200).json({
      success: true,
      department: isFacultyScoped ? req.user.department : "All Departments",
      summary: {
        totalNotices: notices.length,
        published,
        pendingReview,
        rejected,
        totalStudents: students.length,
        byType,
        emailStats: { publishEmailsSent, deadlineRemindersSent },
      },
      notices,
      students,
    });
  } catch (error) {
    console.error("Notice Report Error:", error.message);
    return res.status(500).json({
      success: false,
      message: error.message || "Server error while generating report.",
    });
  }
};

module.exports = {
  uploadNotice,
  getAllNotices,
  getNotice,
  getNoticeFile,
  updateNotice,
  deleteNotice,
  getNoticeReport,
};
