const cron = require("node-cron");
const Notice = require("../model/noticeSchema");
const { sendEmail } = require("./emailService");
const User = require("../model/userSchema");
const PersonalDoc = require("../model/personalDocSchema");

// Check & Send 24-Hour Upcoming Reminders
const checkAndSendReminders = async () => {
  try {
    const now = new Date();
    const next24Hours = new Date(now.getTime() + 24 * 60 * 60 * 1000);

    // 1. Personal Docs reminders
    const personalDocs = await PersonalDoc.find({
      reminderEnabled: true,
      reminderSent: false,
      "extractedDetails.primaryDate": { $gte: now, $lte: next24Hours },
    }).populate("userId", "emailId fullName");

    for (const doc of personalDocs) {
      if (doc.userId?.emailId) {
        const sent = await sendEmail({
          to: doc.userId.emailId,
          subject: `Reminder: ${doc.extractedDetails?.eventName || doc.title}`,
          html: `
            <p>Dear ${doc.userId.fullName},</p>
            <p>Upcoming reminder for <strong>${doc.extractedDetails?.eventName || doc.title}</strong> on ${new Date(doc.extractedDetails.primaryDate).toDateString()}.</p>
          `,
        });

        if (sent) {
          doc.reminderSent = true;
          await doc.save();
        }
      }
    }

    // 2. Published Official Notices reminders
    const upcomingNotices = await Notice.find({
      status: "published",
      deadlineReminderSent: false,
      "extractedDetails.primaryDate": { $gte: now, $lte: next24Hours },
    });

    for (const notice of upcomingNotices) {
      const studentFilter = { role: "student" };
      if (notice.department) studentFilter.department = notice.department;

      const students = await User.find(studentFilter).select("emailId");
      const emails = students.map((s) => s.emailId).filter(Boolean);

      if (emails.length > 0) {
        const sent = await sendEmail({
          bcc: emails,
          subject: `Upcoming Reminder: ${notice.extractedDetails?.eventName || notice.title}`,
          html: `
            <h3>${notice.extractedDetails?.eventName || notice.title}</h3>
            <p>Scheduled for <strong>${new Date(notice.extractedDetails.primaryDate).toDateString()}</strong>.</p>
            ${notice.extractedDetails?.venue ? `<p><strong>Venue:</strong> ${notice.extractedDetails.venue}</p>` : ""}
          `,
        });

        if (sent) {
          notice.deadlineReminderSent = true;
          await notice.save();
        }
      }
    }
  } catch (err) {
    console.error("Reminder Scheduler Error:", err.message);
  }
};

// Start Daily Cron Job
const startReminderJob = () => {
  // Runs daily at 8:00 AM (use "*/1 * * * *" while testing)
  cron.schedule("0 8 * * *", checkAndSendReminders);
  console.log("Reminder scheduler started");
};

module.exports = { startReminderJob, checkAndSendReminders };