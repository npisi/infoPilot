const mongoose = require("mongoose");
const { Schema, model } = mongoose;

const noticeSchema = Schema(
  {
    title: {
      type: String,
      required: true,
    },
    originalFileName: {
      type: String,
      required: true,
    },
    filePath: {
      type: String,
      required: true,
    },
    uploadedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    extractedText: {
      type: String,
      default: "",
    },
    extractedDetails: {
      documentType: {
        type: String,
        enum: [
          "event",
          "exam_timetable",
          "assignment",
          "general_notice",
          "unknown",
        ],
        default: "unknown",
      },
      // For single events or deadlines
      eventName: String,
      primaryDate: Date,
      startTime: String,
      endTime: String,
      venue: String,
      // For exam timetables (an array to hold multiple rows)
      timetable: [
        {
          subject: String,
          examDate: Date,
          time: String,
        },
      ],
      instructions: String,
    },
    category: {
      type: String,
      default: "General",
    },
    department: {
      type: String,
      default: "",
    },
    status: {
      type: String,
      enum: ["processing", "pending review", "published", "rejected"],
      default: "processing",
    },
     publishEmailSent: {
      type: Boolean,
      default: false,
    },
    deadlineReminderSent: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true },
);

module.exports = model("Notice", noticeSchema);
