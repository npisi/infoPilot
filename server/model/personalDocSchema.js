const mongoose = require("mongoose");
const { Schema, model } = mongoose;

const personalDocSchema = Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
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
    category: {
      type: String,
      default: "Personal",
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
      eventName: String,
      primaryDate: Date,
      startTime: String,
      endTime: String,
      venue: String,
      timetable: [
        {
          subject: String,
          examDate: Date,
          time: String,
        },
      ],
      instructions: String,
    },
    reminderEnabled: {
      type: Boolean,
      default: true,
    },
    reminderSent: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

module.exports = model("PersonalDoc", personalDocSchema);
