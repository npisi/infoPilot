import { useEffect, useState } from "react";
import axios from "axios";
import { formatDate, formatDocType } from "../utils/noticeHelpers";

// Escape HTML for Print-to-PDF Report
const escapeHtml = (str) =>
    String(str ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");

const TYPE_BARS = [
    { key: "exam_timetable", label: "Exam Timetables", color: "bg-amber-500" },
    { key: "assignment", label: "Assignments", color: "bg-emerald-500" },
    { key: "event", label: "Events", color: "bg-blue-500" },
    { key: "general_notice", label: "General Notices", color: "bg-slate-400" },
];

// Department Analytics, Charts & PDF Report
const ReportsSection = () => {
    const [report, setReport] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // Fetch Department Summary, Notices & Enrolled Students
    useEffect(() => {
        const fetchReport = async () => {
            try {
                setLoading(true);
                setError("");
                const res = await axios.get(
                    `${import.meta.env.VITE_BASE_URL}/notices/report`,
                    { withCredentials: true }
                );
                if (res.data?.success) {
                    setReport(res.data);
                }
            } catch (err) {
                setError(err.response?.data?.message || "Failed to load report data.");
            } finally {
                setLoading(false);
            }
        };
        fetchReport();
    }, []);

    // Generate Printable PDF Report
    const handleDownloadPdf = () => {
        if (!report) return;
        const { department, summary, notices, students } = report;

        const noticeRows = notices
            .map(
                (n) => `
                <tr>
                    <td>${escapeHtml(n.title || "—")}</td>
                    <td>${escapeHtml(formatDocType(n.extractedDetails?.documentType))}</td>
                    <td>${escapeHtml(formatDate(n.extractedDetails?.primaryDate))}</td>
                    <td>${escapeHtml(n.status || "—")}</td>
                    <td>${n.publishEmailSent ? "Sent" : "Pending"}</td>
                    <td>${n.deadlineReminderSent ? "Sent" : "Scheduled"}</td>
                </tr>`
            )
            .join("");

        const studentRows = students
            .map(
                (s) => `
                <tr>
                    <td>${escapeHtml(s.fullName || "—")}</td>
                    <td>${escapeHtml(s.collegeId || "—")}</td>
                    <td>${escapeHtml(s.emailId || "—")}</td>
                    <td>${escapeHtml(s.department || "—")}</td>
                    <td>${escapeHtml(formatDate(s.createdAt))}</td>
                </tr>`
            )
            .join("");

        const html = `<!DOCTYPE html>
<html>
<head>
  <title>InfoPilot_Report_${escapeHtml(department)}</title>
  <style>
    body { font-family: Arial, sans-serif; color: #0f172a; padding: 28px; }
    h1 { color: #2563eb; margin: 0 0 4px; font-size: 20px; }
    .meta { color: #64748b; font-size: 12px; margin-bottom: 20px; }
    .stats { display: grid; grid-template-columns: repeat(6, 1fr); gap: 8px; margin-bottom: 24px; }
    .stat { border: 1px solid #cbd5e1; border-radius: 6px; padding: 10px; text-align: center; }
    .stat-label { font-size: 10px; color: #64748b; text-transform: uppercase; }
    .stat-val { font-size: 18px; font-weight: bold; margin-top: 4px; }
    h2 { font-size: 14px; margin: 20px 0 8px; }
    table { width: 100%; border-collapse: collapse; font-size: 11px; margin-bottom: 20px; }
    th, td { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: left; }
    th { background: #1e293b; color: #ffffff; }
    @media print { body { padding: 0; } }
  </style>
</head>
<body>
  <h1>InfoPilot — Academic Department Report</h1>
  <div class="meta">Scope: ${escapeHtml(department)} &nbsp;|&nbsp; Generated: ${escapeHtml(new Date().toLocaleString("en-IN"))}</div>
  <div class="stats">
    <div class="stat"><div class="stat-label">Total Notices</div><div class="stat-val">${summary.totalNotices}</div></div>
    <div class="stat"><div class="stat-label">Published</div><div class="stat-val">${summary.published}</div></div>
    <div class="stat"><div class="stat-label">Pending</div><div class="stat-val">${summary.pendingReview}</div></div>
    <div class="stat"><div class="stat-label">Students</div><div class="stat-val">${summary.totalStudents}</div></div>
    <div class="stat"><div class="stat-label">Alerts Sent</div><div class="stat-val">${summary.emailStats.publishEmailsSent}</div></div>
    <div class="stat"><div class="stat-label">24h Reminders</div><div class="stat-val">${summary.emailStats.deadlineRemindersSent}</div></div>
  </div>
  <h2>Notices & Email Delivery Audit (${notices.length})</h2>
  <table>
    <thead><tr><th>Title</th><th>Type</th><th>Date</th><th>Status</th><th>Publish Alert</th><th>24h Reminder</th></tr></thead>
    <tbody>${noticeRows || '<tr><td colspan="6">No notices recorded.</td></tr>'}</tbody>
  </table>
  <h2>Enrolled Students (${students.length})</h2>
  <table>
    <thead><tr><th>Full Name</th><th>College ID</th><th>Email</th><th>Department</th><th>Joined On</th></tr></thead>
    <tbody>${studentRows || '<tr><td colspan="5">No students enrolled.</td></tr>'}</tbody>
  </table>
</body>
</html>`;

        const printWin = window.open("", "_blank", "width=900,height=700");
        if (!printWin) return;
        printWin.document.open();
        printWin.document.write(html);
        printWin.document.close();
        printWin.focus();
        printWin.print();
    };

    if (loading) {
        return (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6 text-sm text-slate-400">
                Loading department report...
            </div>
        );
    }

    if (error) {
        return (
            <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-6 text-sm text-red-400">
                {error}
            </div>
        );
    }

    const { department, summary, notices, students } = report;
    const maxTypeCount = Math.max(
        1,
        ...TYPE_BARS.map((b) => summary.byType?.[b.key] || 0)
    );

    const totalForDonut = Math.max(1, summary.published + summary.pendingReview);
    const publishedPct = Math.round((summary.published / totalForDonut) * 100);
    const radius = 42;
    const circumference = 2 * Math.PI * radius;
    const publishedDash = (publishedPct / 100) * circumference;

    return (
        <div className="space-y-6">
            {/* Header + Download PDF */}
            <section className="flex flex-col gap-4 rounded-2xl border border-slate-800 bg-slate-900/50 p-6 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <span className="inline-block rounded-full border border-blue-500/30 bg-blue-500/10 px-2.5 py-0.5 text-xs font-medium text-blue-400">
                        {department}
                    </span>
                    <h2 className="mt-2 text-lg font-bold text-white">
                        Department Analytics & Reports
                    </h2>
                    <p className="mt-1 text-sm text-slate-400">
                        Notice breakdown, email delivery audit, and enrolled student roster.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={handleDownloadPdf}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-900/50 transition hover:bg-blue-500 cursor-pointer"
                >
                    Download PDF Report
                </button>
            </section>

            {/* Charts Row */}
            <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                {/* Bar Chart: Notices by Type */}
                <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6">
                    <h3 className="text-sm font-bold text-white">Notices by Document Type</h3>
                    <p className="mt-1 text-xs text-slate-400">
                        Distribution across extracted academic categories
                    </p>

                    <div className="mt-5 space-y-4">
                        {TYPE_BARS.map((bar) => {
                            const count = summary.byType?.[bar.key] || 0;
                            const widthPct = Math.round((count / maxTypeCount) * 100);
                            return (
                                <div key={bar.key}>
                                    <div className="mb-1.5 flex justify-between text-xs">
                                        <span className="text-slate-300">{bar.label}</span>
                                        <span className="font-semibold text-white">{count}</span>
                                    </div>
                                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-950">
                                        <div
                                            className={`h-full rounded-full transition-all ${bar.color}`}
                                            style={{ width: `${count === 0 ? 0 : Math.max(8, widthPct)}%` }}
                                        />
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Donut Chart: Publish Rate + Email Stats */}
                <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6">
                    <h3 className="text-sm font-bold text-white">
                        Verification & Email Delivery
                    </h3>
                    <p className="mt-1 text-xs text-slate-400">
                        Published ratio and automated notification coverage
                    </p>

                    <div className="mt-5 flex flex-col items-center gap-6 sm:flex-row">
                        <div className="relative flex h-28 w-28 shrink-0 items-center justify-center">
                            <svg className="h-28 w-28 -rotate-90" viewBox="0 0 100 100">
                                <circle
                                    cx="50"
                                    cy="50"
                                    r={radius}
                                    fill="none"
                                    stroke="#1e293b"
                                    strokeWidth="12"
                                />
                                <circle
                                    cx="50"
                                    cy="50"
                                    r={radius}
                                    fill="none"
                                    stroke="#10b981"
                                    strokeWidth="12"
                                    strokeDasharray={`${publishedDash} ${circumference}`}
                                    strokeLinecap="round"
                                />
                            </svg>
                            <div className="absolute text-center">
                                <p className="text-lg font-bold text-white">{publishedPct}%</p>
                                <p className="text-[10px] text-slate-400">Published</p>
                            </div>
                        </div>

                        <div className="grid w-full grid-cols-2 gap-3 text-xs">
                            <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                                <p className="text-slate-400">Enrolled Students</p>
                                <p className="mt-1 text-xl font-bold text-blue-400">
                                    {summary.totalStudents}
                                </p>
                            </div>
                            <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                                <p className="text-slate-400">Pending Review</p>
                                <p className="mt-1 text-xl font-bold text-amber-400">
                                    {summary.pendingReview}
                                </p>
                            </div>
                            <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                                <p className="text-slate-400">Publish Alerts Sent</p>
                                <p className="mt-1 text-xl font-bold text-emerald-400">
                                    {summary.emailStats.publishEmailsSent}
                                </p>
                            </div>
                            <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                                <p className="text-slate-400">24h Reminders Sent</p>
                                <p className="mt-1 text-xl font-bold text-white">
                                    {summary.emailStats.deadlineRemindersSent}
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Notices Audit Table */}
            <section className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6">
                <h3 className="text-base font-bold text-white">
                    Notices & Email Delivery Audit ({notices.length})
                </h3>
                <div className="mt-4 overflow-x-auto">
                    <table className="w-full min-w-160 text-left text-xs">
                        <thead>
                            <tr className="border-b border-slate-800 uppercase tracking-wider text-slate-400">
                                <th className="pb-3 pr-4">Title</th>
                                <th className="pb-3 pr-4">Type</th>
                                <th className="pb-3 pr-4">Date</th>
                                <th className="pb-3 pr-4">Status</th>
                                <th className="pb-3 pr-4">Publish Alert</th>
                                <th className="pb-3">24h Reminder</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/70">
                            {notices.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="py-6 text-center text-slate-400">
                                        No notices recorded yet.
                                    </td>
                                </tr>
                            ) : (
                                notices.map((n) => (
                                    <tr key={n._id}>
                                        <td className="py-3 pr-4 font-medium text-white">{n.title}</td>
                                        <td className="py-3 pr-4 text-slate-300">
                                            {formatDocType(n.extractedDetails?.documentType)}
                                        </td>
                                        <td className="py-3 pr-4 text-slate-400">
                                            {formatDate(n.extractedDetails?.primaryDate)}
                                        </td>
                                        <td className="py-3 pr-4 capitalize text-slate-300">
                                            {n.status}
                                        </td>
                                        <td className="py-3 pr-4">
                                            <span
                                                className={
                                                    n.publishEmailSent
                                                        ? "text-emerald-400"
                                                        : "text-slate-500"
                                                }
                                            >
                                                {n.publishEmailSent ? "Sent ✓" : "Pending"}
                                            </span>
                                        </td>
                                        <td className="py-3">
                                            <span
                                                className={
                                                    n.deadlineReminderSent
                                                        ? "text-emerald-400"
                                                        : "text-slate-500"
                                                }
                                            >
                                                {n.deadlineReminderSent ? "Sent ✓" : "Scheduled"}
                                            </span>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </section>

            {/* Enrolled Students Roster */}
            <section className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6">
                <h3 className="text-base font-bold text-white">
                    Enrolled Students ({students.length})
                </h3>
                <div className="mt-4 overflow-x-auto">
                    <table className="w-full min-w-160 text-left text-xs">
                        <thead>
                            <tr className="border-b border-slate-800 uppercase tracking-wider text-slate-400">
                                <th className="pb-3 pr-4">Full Name</th>
                                <th className="pb-3 pr-4">College ID</th>
                                <th className="pb-3 pr-4">Email</th>
                                <th className="pb-3 pr-4">Department</th>
                                <th className="pb-3">Joined On</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/70">
                            {students.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="py-6 text-center text-slate-400">
                                        No students enrolled in this department yet.
                                    </td>
                                </tr>
                            ) : (
                                students.map((s) => (
                                    <tr key={s._id}>
                                        <td className="py-3 pr-4 font-medium text-white">
                                            {s.fullName}
                                        </td>
                                        <td className="py-3 pr-4 text-slate-300">
                                            {s.collegeId || "—"}
                                        </td>
                                        <td className="py-3 pr-4 text-slate-400">{s.emailId}</td>
                                        <td className="py-3 pr-4 text-slate-300">
                                            {s.department || "—"}
                                        </td>
                                        <td className="py-3 text-slate-400">
                                            {formatDate(s.createdAt)}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </section>
        </div>
    );
};

export default ReportsSection;
