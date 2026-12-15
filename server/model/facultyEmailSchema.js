const mongoose = require("mongoose");

// Allowlist for Faculty Email Auto-Role Detection
const facultyEmailSchema = new mongoose.Schema({
    emailId: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    }
}, { timestamps: true });

module.exports = mongoose.model("FacultyEmail", facultyEmailSchema, "facultyemails");
