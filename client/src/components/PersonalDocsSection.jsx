import { useRef, useState } from "react";
import axios from "axios";
import {
    buildGoogleMapsUrl,
    formatDate,
    formatDocType,
} from "../utils/noticeHelpers";
import AddToCalendarButton from "./AddToCalendarButton";

// Student Private Document Manager
const PersonalDocsSection = ({
    docs,
    setDocs,
    loading,
    searchQuery,
    setSearchQuery,
    onSelect,
}) => {
    const fileInputRef = useRef(null);
    const [file, setFile] = useState(null);
    const [title, setTitle] = useState("");
    const [category, setCategory] = useState("Personal");
    const [uploading, setUploading] = useState(false);
    const [uploadStatus, setUploadStatus] = useState(null);

    // Upload & Auto-Extract Personal Document
    const handleUpload = async (e) => {
        e.preventDefault();
        setUploadStatus(null);

        if (!file) {
            setUploadStatus({
                type: "error",
                message: "Please select a screenshot, PDF, or document first.",
            });
            return;
        }

        const formData = new FormData();
        formData.append("document", file);
        formData.append("title", title.trim() || file.name);
        formData.append("category", category);

        try {
            setUploading(true);
            const res = await axios.post(
                `${import.meta.env.VITE_BASE_URL}/personal-docs/upload`,
                formData,
                {
                    withCredentials: true,
                    headers: { "Content-Type": "multipart/form-data" },
                }
            );

            if (res.data?.doc) {
                setDocs((prev) => [res.data.doc, ...prev]);
            }
            setUploadStatus({
                type: "success",
                message: "Document scanned and added to your personal schedule!",
            });
            setFile(null);
            setTitle("");
            setCategory("Personal");
            if (fileInputRef.current) fileInputRef.current.value = "";
        } catch (err) {
            setUploadStatus({
                type: "error",
                message: err.response?.data?.message || "Failed to upload document.",
            });
        } finally {
            setUploading(false);
        }
    };

    // Toggle 24h Email Reminder
    const handleToggleReminder = async (doc) => {
        const nextVal = !doc.reminderEnabled;
        setDocs((prev) =>
            prev.map((d) => (d._id === doc._id ? { ...d, reminderEnabled: nextVal } : d))
        );
        try {
            await axios.patch(
                `${import.meta.env.VITE_BASE_URL}/personal-docs/${doc._id}`,
                { reminderEnabled: nextVal },
                { withCredentials: true }
            );
        } catch {
            setDocs((prev) =>
                prev.map((d) => (d._id === doc._id ? { ...d, reminderEnabled: !nextVal } : d))
            );
        }
    };

    // Delete Personal Document
    const handleDelete = async (id) => {
        try {
            await axios.delete(`${import.meta.env.VITE_BASE_URL}/personal-docs/${id}`, {
                withCredentials: true,
            });
            setDocs((prev) => prev.filter((d) => d._id !== id));
        } catch {
            // ignore delete failure
        }
    };

    const q = searchQuery.trim().toLowerCase();
    const filteredDocs = docs.filter(
        (item) =>
            !q ||
            item.title?.toLowerCase().includes(q) ||
            item.extractedDetails?.eventName?.toLowerCase().includes(q) ||
            item.category?.toLowerCase().includes(q)
    );

    return (
        <div className="space-y-6">
            {/* Upload Personal Document */}
            <section className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6">
                <h2 className="text-lg font-bold text-white">Upload Personal Document</h2>
                <p className="mt-1 text-sm text-slate-400">
                    Upload a WhatsApp screenshot, PDF, or circular—InfoPilot extracts dates, venues, and deadlines automatically.
                </p>

                {uploadStatus && (
                    <div
                        className={`mt-4 rounded-lg border px-4 py-2.5 text-sm ${
                            uploadStatus.type === "success"
                                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                                : "border-red-500/30 bg-red-500/10 text-red-400"
                        }`}
                    >
                        {uploadStatus.message}
                    </div>
                )}

                <form onSubmit={handleUpload} className="mt-4 space-y-4">
                    <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-700 bg-slate-950/60 px-6 py-6 text-center transition hover:border-slate-600">
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept=".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx"
                            onChange={(e) => {
                                const selected = e.target.files?.[0] || null;
                                setFile(selected);
                                setUploadStatus(null);
                                if (selected && !title.trim()) {
                                    setTitle(
                                        selected.name
                                            .replace(/\.[^/.]+$/, "")
                                            .replace(/[_-]+/g, " ")
                                    );
                                }
                            }}
                            className="hidden"
                        />
                        <p className="text-sm font-medium text-slate-200">
                            {file ? file.name : "Click to choose a file"}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                            PDF, JPG, PNG, WEBP, DOC, DOCX (private to your account)
                        </p>
                    </label>

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                        <div className="md:col-span-2">
                            <input
                                type="text"
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                placeholder="Title (optional)"
                                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
                            />
                        </div>
                        <select
                            value={category}
                            onChange={(e) => setCategory(e.target.value)}
                            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
                        >
                            <option value="Personal">Personal</option>
                            <option value="Exam Timetable">Exam Timetable</option>
                            <option value="Assignment">Assignment</option>
                            <option value="Event">Event</option>
                        </select>
                    </div>

                    <div className="flex justify-end">
                        <button
                            type="submit"
                            disabled={uploading}
                            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-900/50 transition hover:bg-blue-500 disabled:opacity-60 cursor-pointer"
                        >
                            {uploading && (
                                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                            )}
                            {uploading ? "Scanning & Extracting..." : "Scan & Add"}
                        </button>
                    </div>
                </form>
            </section>

            {/* Personal Docs List */}
            <section className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h2 className="text-lg font-bold text-white">Personal Docs</h2>
                        <p className="mt-1 text-sm text-slate-400">
                            Your private uploaded circulars, schedules, and reminders.
                        </p>
                    </div>
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search..."
                        className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-2 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none sm:w-64"
                    />
                </div>

                {loading ? (
                    <p className="mt-6 text-sm text-slate-400">Loading...</p>
                ) : filteredDocs.length === 0 ? (
                    <p className="mt-6 text-sm text-slate-400">
                        No personal documents uploaded yet.
                    </p>
                ) : (
                    <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
                        {filteredDocs.map((item) => {
                            const d = item.extractedDetails || {};
                            const mapsUrl = buildGoogleMapsUrl(d.venue);

                            return (
                                <div
                                    key={item._id}
                                    className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-950/70 p-5"
                                >
                                    <div>
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="rounded-full border border-blue-500/30 bg-blue-500/10 px-2.5 py-0.5 text-xs font-medium text-blue-400">
                                                {formatDocType(d.documentType)}
                                            </span>
                                            <span className="rounded-md border border-slate-700 bg-slate-900 px-2 py-0.5 text-xs text-slate-400">
                                                {item.category || "Personal"}
                                            </span>
                                        </div>

                                        <h3 className="mt-3 text-base font-bold text-white">
                                            {d.eventName || item.title}
                                        </h3>

                                        <div className="mt-2 space-y-1 text-xs text-slate-400">
                                            <p>Date: {formatDate(d.primaryDate)}</p>
                                            {(d.startTime || d.endTime) && (
                                                <p>
                                                    Time: {d.startTime}
                                                    {d.endTime ? ` - ${d.endTime}` : ""}
                                                </p>
                                            )}
                                            {d.venue && <p>Venue: {d.venue}</p>}
                                        </div>
                                    </div>

                                    <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-800 pt-3">
                                        <button
                                            type="button"
                                            onClick={() => onSelect({ ...item, isPersonal: true })}
                                            className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-blue-500 cursor-pointer"
                                        >
                                            View Details
                                        </button>
                                        <AddToCalendarButton item={item} isPersonal />
                                        {mapsUrl && (
                                            <a
                                                href={mapsUrl}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-emerald-400 transition hover:bg-slate-800"
                                            >
                                                Open in Maps
                                            </a>
                                        )}
                                        <button
                                            type="button"
                                            onClick={() => handleToggleReminder(item)}
                                            className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                                                item.reminderEnabled
                                                    ? "border-amber-500/30 bg-amber-500/10 text-amber-400"
                                                    : "border-slate-700 bg-slate-900 text-slate-400"
                                            }`}
                                        >
                                            {item.reminderEnabled
                                                ? "Reminder: On"
                                                : "Reminder: Off"}
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => handleDelete(item._id)}
                                            className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs font-semibold text-red-400 transition hover:bg-red-500/20 cursor-pointer"
                                        >
                                            Delete
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </section>
        </div>
    );
};

export default PersonalDocsSection;
