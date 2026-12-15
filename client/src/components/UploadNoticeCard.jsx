import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

// Official Notice Upload Card (Faculty)
const UploadNoticeCard = ({ onUploadSuccess }) => {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("General");
  const [uploading, setUploading] = useState(false);
  const [status, setStatus] = useState(null);

  const handleFileChange = (e) => {
    const selected = e.target.files?.[0] || null;
    setFile(selected);
    setStatus(null);
    if (selected && !title.trim()) {
      const cleanName = selected.name.replace(/\.[^/.]+$/, "").replace(/[_-]+/g, " ");
      setTitle(cleanName);
    }
  };

  // Submit Notice File for OCR & AI Extraction
  const handleUpload = async (e) => {
    e.preventDefault();
    setStatus(null);

    if (!file) {
      setStatus({
        type: "error",
        message: "Please select a file before uploading.",
      });
      return;
    }

    const formData = new FormData();
    formData.append("document", file);
    formData.append("title", title.trim() || file.name);
    formData.append("category", category);
    formData.append("status", "pending review");

    try {
      setUploading(true);
      const res = await axios.post(
        `${import.meta.env.VITE_BASE_URL}/notices/upload`,
        formData,
        {
          withCredentials: true,
          headers: { "Content-Type": "multipart/form-data" },
        }
      );

      setStatus({
        type: "success",
        message: res.data?.message || "Notice uploaded and parsed successfully!",
      });
      onUploadSuccess?.(res.data?.notice);

      setFile(null);
      setTitle("");
      setCategory("General");
      if (fileInputRef.current) fileInputRef.current.value = "";

      if (res.data?.notice?._id) {
        navigate(`/teacher/analyze/${res.data.notice._id}`);
      }
    } catch (err) {
      setStatus({
        type: "error",
        message:
          err.response?.data?.message ||
          err.response?.data?.error ||
          "Upload failed. Make sure you are logged in.",
      });
    } finally {
      setUploading(false);
    }
  };

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6">
      <h2 className="text-lg font-bold text-white">Upload Official Notice</h2>
      <p className="mt-1 text-sm text-slate-400">
        Select a PDF, image, or Word document to extract details.
      </p>

      {status && (
        <div
          className={`mt-4 rounded-lg border px-4 py-2.5 text-sm ${
            status.type === "success"
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
              : "border-red-500/30 bg-red-500/10 text-red-400"
          }`}
        >
          {status.message}
        </div>
      )}

      <form onSubmit={handleUpload} className="mt-5 space-y-4">
        <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-700 bg-slate-950/60 px-6 py-8 text-center transition hover:border-slate-600">
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx"
            onChange={handleFileChange}
            className="hidden"
          />
          <p className="text-sm font-medium text-slate-200">
            {file ? file.name : "Click to choose a file"}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            PDF, JPG, PNG, WEBP, DOC, DOCX (max 10 MB)
          </p>
        </label>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="md:col-span-2">
            <label className="mb-1 block text-sm font-medium text-slate-300">
              Notice Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. MCA Sem-I Midterm Timetable"
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-2 text-white focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-300">
              Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-2 text-white focus:border-blue-500 focus:outline-none"
            >
              <option value="General">General</option>
              <option value="Exam Timetable">Exam Timetable</option>
              <option value="Assignment">Assignment</option>
              <option value="Event">Event</option>
            </select>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={uploading}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-900/50 transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
          >
            {uploading && (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
            )}
            {uploading ? "Processing OCR..." : "Upload & Extract"}
          </button>
        </div>
      </form>
    </section>
  );
};

export default UploadNoticeCard;
