const mongoose = require("mongoose");

const facultyEmailSchema = new mongoose.Schema({
    emailId: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    }
}, { timestamps: true });

module.exports = mongoose.model(
    "FacultyEmail",
    facultyEmailSchema,
    "facultyemails"
);

module.exports = mongoose.model("FacultyEmail", facultyEmailSchema, "facultyemails");
