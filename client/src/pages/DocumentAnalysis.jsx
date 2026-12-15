import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import axios from "axios";

const DOC_TYPES = [
  { value: "exam_timetable", label: "Exam Timetable" },
  { value: "assignment", label: "Assignment" },
  { value: "event", label: "Event" },
  { value: "general_notice", label: "General Notice" },
  { value: "unknown", label: "Unknown" },
];

const CATEGORIES = ["General", "Exam Timetable", "Assignment", "Event"];

// Format Date for HTML <input type="date">
const toDateInputValue = (val) => {
  if (!val) return "";
  const d = new Date(val);
  if (isNaN(d.getTime())) return "";
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
};

// Faculty Review, Edit & Publish Workspace
const DocumentAnalysis = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [alert, setAlert] = useState(null);

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("General");
  const [status, setStatus] = useState("pending review");
  const [originalFileName, setOriginalFileName] = useState("");
  const [extractedText, setExtractedText] = useState("");

  const [documentType, setDocumentType] = useState("general_notice");
  const [eventName, setEventName] = useState("");
  const [primaryDate, setPrimaryDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [venue, setVenue] = useState("");
  const [instructions, setInstructions] = useState("");
  const [timetable, setTimetable] = useState([]);

  // Load Notice Details for Review
  useEffect(() => {
    const fetchNotice = async () => {
      try {
        setLoading(true);
        setError("");
        const res = await axios.get(
          `${import.meta.env.VITE_BASE_URL}/notices/${id}`,
          { withCredentials: true }
        );

        const n = res.data?.notice;
        if (!n) {
          setError("Notice not found.");
          return;
        }

        setTitle(n.title || "");
        setCategory(n.category || "General");
        setStatus(n.status || "pending review");
        setOriginalFileName(n.originalFileName || "");
        setExtractedText(n.extractedText || "");

        const d = n.extractedDetails || {};
        setDocumentType(d.documentType || "general_notice");
        setEventName(d.eventName || "");
        setPrimaryDate(toDateInputValue(d.primaryDate));
        setStartTime(d.startTime || "");
        setEndTime(d.endTime || "");
        setVenue(d.venue || "");
        setInstructions(d.instructions || "");
        setTimetable(
          Array.isArray(d.timetable)
            ? d.timetable.map((row) => ({
                subject: row.subject || "",
                examDate: toDateInputValue(row.examDate),
                time: row.time || "",
              }))
            : []
        );
      } catch (err) {
        setError(
          err.response?.data?.message || "Failed to load notice details."
        );
      } finally {
        setLoading(false);
      }
    };

    if (id) fetchNotice();
  }, [id]);

  // Timetable Row Handlers
  const handleRowChange = (index, field, value) => {
    setTimetable((prev) =>
      prev.map((row, i) => (i === index ? { ...row, [field]: value } : row))
    );
  };

  const handleAddRow = () => {
    setTimetable((prev) => [
      ...prev,
      { subject: "", examDate: primaryDate || "", time: "" },
    ]);
  };

  const handleRemoveRow = (index) => {
    setTimetable((prev) => prev.filter((_, i) => i !== index));
  };

  // Save Draft or Publish Official Notice
  const handleSave = async (nextStatus) => {
    setAlert(null);
    const payload = {
      title: title.trim(),
      category,
      status: nextStatus || status,
      extractedText,
      extractedDetails: {
        documentType,
        eventName: eventName.trim(),
        primaryDate: primaryDate || null,
        startTime: startTime.trim(),
        endTime: endTime.trim(),
        venue: venue.trim(),
        instructions: instructions.trim(),
        timetable: timetable.map((row) => ({
          subject: row.subject.trim(),
          examDate: row.examDate || null,
          time: row.time.trim(),
        })),
      },
    };

    try {
      setSaving(true);
      await axios.patch(
        `${import.meta.env.VITE_BASE_URL}/notices/${id}`,
        payload,
        { withCredentials: true }
      );
      if (nextStatus) setStatus(nextStatus);
      setAlert({
        type: "success",
        message:
          nextStatus === "published"
            ? "Notice published successfully!"
            : "Changes saved successfully.",
      });
    } catch (err) {
      setAlert({
        type: "error",
        message:
          err.response?.data?.message ||
          "Could not save changes (check PATCH /notices/:id endpoint).",
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 font-sans text-slate-300">
        <div className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-900/60 px-6 py-4">
          <span className="h-5 w-5 animate-spin rounded-full border-2 border-blue-500/30 border-t-blue-500" />
          <span className="text-sm font-medium">Loading notice analysis...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-950 px-4 font-sans text-slate-300">
        <div className="max-w-md rounded-2xl border border-red-500/30 bg-red-500/10 p-6 text-center">
          <p className="text-sm text-red-400">{error}</p>
          <button
            type="button"
            onClick={() => navigate("/teacher/dashboard")}
            className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 cursor-pointer"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 font-sans text-slate-300">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-800 bg-slate-950/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-4">
            <Link
              to="/teacher/dashboard"
              className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-300 transition hover:bg-slate-800 hover:text-white"
            >
              ← Dashboard
            </Link>
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="text-base font-bold text-white sm:text-lg">
                  Review & Edit Notice
                </h1>
                <span className="rounded-full border border-blue-500/30 bg-blue-500/10 px-2.5 py-0.5 text-xs font-medium capitalize text-blue-400">
                  {status}
                </span>
              </div>
              {originalFileName && (
                <p className="text-xs text-slate-400">File: {originalFileName}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSave("pending review")}
              className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-semibold text-slate-200 transition hover:bg-slate-800 disabled:opacity-60 cursor-pointer sm:text-sm"
            >
              {saving ? "Saving..." : "Save Draft"}
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSave("published")}
              className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-md shadow-blue-900/50 transition hover:bg-blue-500 disabled:opacity-60 cursor-pointer sm:text-sm"
            >
              Publish Notice
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        {alert && (
          <div
            className={`rounded-lg border px-4 py-3 text-sm ${
              alert.type === "success"
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                : "border-red-500/30 bg-red-500/10 text-red-400"
            }`}
          >
            {alert.message}
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Raw OCR / Extracted Text */}
          <section className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6 backdrop-blur-xl lg:col-span-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-white">Raw Extracted Text</h2>
                <p className="mt-1 text-xs text-slate-400">
                  Cross-check or edit the raw OCR text extracted from the document.
                </p>
              </div>
              <a
                href={`${import.meta.env.VITE_BASE_URL}/notices/${id}/file`}
                target="_blank"
                rel="noreferrer"
                className="shrink-0 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-semibold text-blue-400 transition hover:border-blue-500 hover:text-white"
              >
                View Original
              </a>
            </div>
            <textarea
              value={extractedText}
              onChange={(e) => setExtractedText(e.target.value)}
              rows={22}
              className="mt-4 w-full rounded-xl border border-slate-700 bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-200 focus:border-blue-500 focus:outline-none"
            />
          </section>

          {/* Right: Structured Details Editor */}
          <section className="space-y-6 rounded-2xl border border-slate-800 bg-slate-900/50 p-6 backdrop-blur-xl lg:col-span-7">
            <div>
              <h2 className="text-base font-bold text-white">Parsed Notice Details</h2>
              <p className="mt-1 text-xs text-slate-400">
                Verify and correct the structured fields before publishing to students.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-slate-400">
                  Notice Title
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-400">
                  Document Type
                </label>
                <select
                  value={documentType}
                  onChange={(e) => setDocumentType(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
                >
                  {DOC_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-400">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-slate-400">
                  Event / Exam Name
                </label>
                <input
                  type="text"
                  value={eventName}
                  onChange={(e) => setEventName(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-400">
                  Primary Date
                </label>
                <input
                  type="date"
                  value={primaryDate}
                  onChange={(e) => setPrimaryDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-400">
                  Venue
                </label>
                <input
                  type="text"
                  value={venue}
                  onChange={(e) => setVenue(e.target.value)}
                  placeholder="e.g. Seminar Hall 2"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-2 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-400">
                  Start Time
                </label>
                <input
                  type="text"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  placeholder="e.g. 09:45 AM"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-2 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-400">
                  End Time
                </label>
                <input
                  type="text"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  placeholder="e.g. 11:00 AM"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-2 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            {/* Timetable Rows */}
            {(documentType === "exam_timetable" || timetable.length > 0) && (
              <div className="space-y-3 border-t border-slate-800 pt-5">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-white">
                    Timetable Schedule ({timetable.length})
                  </h3>
                  <button
                    type="button"
                    onClick={handleAddRow}
                    className="rounded-lg border border-blue-500/30 bg-blue-500/10 px-3 py-1.5 text-xs font-semibold text-blue-400 transition hover:bg-blue-500/20 cursor-pointer"
                  >
                    + Add Row
                  </button>
                </div>

                {timetable.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    No timetable rows extracted yet. Click "+ Add Row" to add one.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {timetable.map((row, idx) => (
                      <div
                        key={idx}
                        className="grid grid-cols-1 gap-2 rounded-xl border border-slate-800 bg-slate-950/60 p-3 sm:grid-cols-12"
                      >
                        <input
                          type="text"
                          value={row.subject}
                          onChange={(e) =>
                            handleRowChange(idx, "subject", e.target.value)
                          }
                          placeholder="Subject"
                          className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white focus:border-blue-500 focus:outline-none sm:col-span-5"
                        />
                        <input
                          type="date"
                          value={row.examDate}
                          onChange={(e) =>
                            handleRowChange(idx, "examDate", e.target.value)
                          }
                          className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white focus:border-blue-500 focus:outline-none sm:col-span-3"
                        />
                        <input
                          type="text"
                          value={row.time}
                          onChange={(e) =>
                            handleRowChange(idx, "time", e.target.value)
                          }
                          placeholder="09:45-11:00"
                          className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white focus:border-blue-500 focus:outline-none sm:col-span-3"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveRow(idx)}
                          className="rounded-lg border border-red-500/30 bg-red-500/10 px-2 py-1.5 text-xs font-medium text-red-400 transition hover:bg-red-500/20 cursor-pointer sm:col-span-1"
                          title="Remove row"
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Instructions */}
            <div className="border-t border-slate-800 pt-5">
              <label className="mb-1 block text-xs font-medium text-slate-400">
                Instructions / Notes
              </label>
              <textarea
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                rows={4}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
              />
            </div>
          </section>
        </div>
      </main>
    </div>
  );
};

export default DocumentAnalysis;
