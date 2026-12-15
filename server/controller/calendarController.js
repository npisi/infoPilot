const axios = require("axios");
const mongoose = require("mongoose");
const Notice = require("../model/noticeSchema");
const PersonalDoc = require("../model/personalDocSchema");

const TIMEZONE = "Asia/Kolkata";
const GOOGLE_CALENDAR_EVENTS_URL =
  "https://www.googleapis.com/calendar/v3/calendars/primary/events";

// Date & Time Formatting Helpers
const toYyyyMmDd = (dateVal) => {
  const d = new Date(dateVal);
  if (isNaN(d.getTime())) return null;
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
};

const nextDayYyyyMmDd = (yyyyMmDd) => {
  const [y, m, d] = yyyyMmDd.split("-").map(Number);
  return toYyyyMmDd(new Date(y, m - 1, d + 1));
};

const parseClockTime = (timeStr) => {
  if (!timeStr || typeof timeStr !== "string") return null;
  const normalized = timeStr.replace(/noon/gi, "pm").trim();
  const match = normalized.match(/^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?$/i);
  if (!match) return null;

  let hours = Number(match[1]);
  const mins = Number(match[2] || 0);
  const meridiem = match[3]?.toUpperCase();
  if (meridiem === "PM" && hours < 12) hours += 12;
  if (meridiem === "AM" && hours === 12) hours = 0;
  if (hours > 23 || mins > 59) return null;

  return { hours, mins };
};

const parseTimeRange = (rangeStr) => {
  if (!rangeStr || typeof rangeStr !== "string") return { start: null, end: null };
  const parts = rangeStr.split(/\s*(?:-|–|—|to)\s*/i);
  const start = parseClockTime(parts[0]);
  const end = parts[1] ? parseClockTime(parts[1]) : null;

  if (
    start &&
    end &&
    !/\b(?:am|pm)\b/i.test(parts[0]) &&
    /\bpm\b/i.test(parts[1]) &&
    start.hours >= 1 &&
    start.hours <= 7
  ) {
    start.hours += 12;
  }

  return { start, end };
};

// Build Google Calendar Event Payload
const buildCalendarEvent = ({ summary, dateVal, startStr, endStr, location, description }) => {
  const dateStr = toYyyyMmDd(dateVal);
  if (!dateStr) return null;

  const startClock = parseClockTime(startStr);
  let endClock = parseClockTime(endStr);

  if (startClock) {
    if (!endClock) {
      const totalMins = startClock.hours * 60 + startClock.mins + 60;
      endClock = {
        hours: Math.min(23, Math.floor(totalMins / 60)),
        mins: totalMins % 60,
      };
    }
    const startIso = `${dateStr}T${String(startClock.hours).padStart(2, "0")}:${String(startClock.mins).padStart(2, "0")}:00+05:30`;
    const endIso = `${dateStr}T${String(endClock.hours).padStart(2, "0")}:${String(endClock.mins).padStart(2, "0")}:00+05:30`;

    return {
      summary,
      location: location || undefined,
      description: description || undefined,
      start: { dateTime: startIso, timeZone: TIMEZONE },
      end: { dateTime: endIso, timeZone: TIMEZONE },
    };
  }

  return {
    summary,
    location: location || undefined,
    description: description || undefined,
    start: { date: dateStr },
    end: { date: nextDayYyyyMmDd(dateStr) },
  };
};

// Sync Notice or Personal Doc Events to Google Calendar
const syncToGoogleCalendar = async (req, res) => {
  try {
    const { accessToken, itemId, source = "notice" } = req.body;

    if (!accessToken || typeof accessToken !== "string") {
      return res.status(400).json({
        success: false,
        message: "Google Calendar access token is required.",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(itemId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid item ID.",
      });
    }

    let item;
    if (source === "personal") {
      item = await PersonalDoc.findOne({ _id: itemId, userId: req.user._id });
    } else {
      item = await Notice.findById(itemId).populate("uploadedBy", "department");
      if (item && req.user.role === "student") {
        const noticeDept = item.department || item.uploadedBy?.department || "";
        if (
          item.status !== "published" ||
          (req.user.department && noticeDept !== req.user.department)
        ) {
          return res.status(403).json({
            success: false,
            message: "Access denied for this notice.",
          });
        }
      }
    }

    if (!item) {
      return res.status(404).json({
        success: false,
        message: "Document not found.",
      });
    }

    const details = item.extractedDetails || {};
    const eventsToCreate = [];

    if (Array.isArray(details.timetable) && details.timetable.length > 0) {
      for (const row of details.timetable) {
        const isAllDay = /all\s*day/i.test(row.time || "");
        const { start, end } = isAllDay
          ? { start: null, end: null }
          : parseTimeRange(row.time);
        const startStr = isAllDay
          ? ""
          : start
            ? `${start.hours}:${String(start.mins).padStart(2, "0")}`
            : details.startTime;
        const endStr = isAllDay
          ? ""
          : end
            ? `${end.hours}:${String(end.mins).padStart(2, "0")}`
            : details.endTime;

        const ev = buildCalendarEvent({
          summary: `${row.subject || "Exam"} (${details.eventName || item.title})`,
          dateVal: row.examDate || details.primaryDate,
          startStr,
          endStr,
          location: details.venue,
          description: details.instructions,
        });
        if (ev) eventsToCreate.push(ev);
      }
    } else {
      const ev = buildCalendarEvent({
        summary: details.eventName || item.title,
        dateVal: details.primaryDate,
        startStr: details.startTime,
        endStr: details.endTime,
        location: details.venue,
        description: details.instructions,
      });
      if (ev) eventsToCreate.push(ev);
    }

    if (eventsToCreate.length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid date found to add to Google Calendar.",
      });
    }

    await Promise.all(
      eventsToCreate.map((eventBody) =>
        axios.post(GOOGLE_CALENDAR_EVENTS_URL, eventBody, {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
        })
      )
    );

    return res.status(200).json({
      success: true,
      createdCount: eventsToCreate.length,
      message: `Added ${eventsToCreate.length} event${eventsToCreate.length > 1 ? "s" : ""} to Google Calendar.`,
    });
  } catch (err) {
    const errMsg = err.response?.data?.error?.message || err.message;
    console.error("Calendar Sync Error:", errMsg);

    if (err.response?.status === 401) {
      return res.status(401).json({
        success: false,
        message: "Google Calendar authorization expired. Please try again.",
      });
    }

    return res.status(500).json({
      success: false,
      message: errMsg || "Failed to add event to Google Calendar.",
    });
  }
};

module.exports = { syncToGoogleCalendar };
