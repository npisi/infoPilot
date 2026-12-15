import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import PersonalDocsSection from "../components/PersonalDocsSection";
import NoticeDetailModal from "../components/NoticeDetailModal";
import AddToCalendarButton from "../components/AddToCalendarButton";
import {
    buildGoogleMapsUrl,
    formatDate,
    formatDocType,
} from "../utils/noticeHelpers";

const NAV_ITEMS = [
    { id: "all", label: "All Notices" },
    { id: "exam_timetable", label: "Exam Timetables" },
    { id: "assignment", label: "Assignments" },
    { id: "event", label: "Events" },
    { id: "personal", label: "Personal Docs" },
];

// Student Portal (Official Notices & Personal Docs)
const StudentDashboard = () => {
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState("all");
    const [searchQuery, setSearchQuery] = useState("");
    const [notices, setNotices] = useState([]);
    const [personalDocs, setPersonalDocs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedItem, setSelectedItem] = useState(null);

    const [currentUser] = useState(() => {
        try {
            return JSON.parse(localStorage.getItem("user") || "{}");
        } catch {
            return {};
        }
    });

    // Fetch Official Notices & Personal Docs
    useEffect(() => {
        const fetchAll = async () => {
            try {
                setLoading(true);
                const [noticesRes, personalRes] = await Promise.allSettled([
                    axios.get(`${import.meta.env.VITE_BASE_URL}/notices`, {
                        withCredentials: true,
                    }),
                    axios.get(`${import.meta.env.VITE_BASE_URL}/personal-docs`, {
                        withCredentials: true,
                    }),
                ]);

                if (
                    noticesRes.status === "fulfilled" &&
                    Array.isArray(noticesRes.value.data?.notices)
                ) {
                    setNotices(noticesRes.value.data.notices);
                }
                if (
                    personalRes.status === "fulfilled" &&
                    Array.isArray(personalRes.value.data?.docs)
                ) {
                    setPersonalDocs(personalRes.value.data.docs);
                }
            } finally {
                setLoading(false);
            }
        };
        fetchAll();
    }, []);

    // Logout
    const handleLogout = async () => {
        try {
            await axios.post(
                `${import.meta.env.VITE_BASE_URL}/auth/logout`,
                {},
                { withCredentials: true }
            );
        } catch {
            // proceed to login
        } finally {
            localStorage.removeItem("user");
            navigate("/login");
        }
    };

    const stats = [
        { label: "Published Notices", value: notices.length, color: "text-white" },
        {
            label: "Exam Timetables",
            value: notices.filter((n) => n.extractedDetails?.documentType === "exam_timetable").length,
            color: "text-amber-400",
        },
        {
            label: "Assignments",
            value: notices.filter((n) => n.extractedDetails?.documentType === "assignment").length,
            color: "text-emerald-400",
        },
        { label: "Personal Docs", value: personalDocs.length, color: "text-blue-400" },
    ];

    const q = searchQuery.trim().toLowerCase();
    const filteredNotices = notices.filter((item) => {
        const matchesTab =
            activeTab === "all" || item.extractedDetails?.documentType === activeTab;
        const matchesSearch =
            !q ||
            item.title?.toLowerCase().includes(q) ||
            item.extractedDetails?.eventName?.toLowerCase().includes(q) ||
            item.category?.toLowerCase().includes(q);
        return matchesTab && matchesSearch;
    });

    return (
        <div className="flex min-h-screen bg-slate-950 font-sans text-slate-300">
            {/* Left Sidebar */}
            <aside className="hidden w-64 flex-col border-r border-slate-800 bg-slate-900/50 p-4 md:flex">
                <Link to="/" className="mb-8 flex items-center gap-3 px-2">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-lg font-bold text-white shadow-lg shadow-blue-900/50">
                        ✦
                    </div>
                    <span className="text-xl font-bold text-white">
                        Info<span className="text-blue-500">Pilot</span>
                    </span>
                </Link>

                <nav className="space-y-1.5">
                    {NAV_ITEMS.map((item) => (
                        <button
                            key={item.id}
                            onClick={() => setActiveTab(item.id)}
                            className={`w-full rounded-lg px-4 py-2.5 text-left text-sm font-medium transition cursor-pointer ${
                                activeTab === item.id
                                    ? "bg-blue-600 text-white shadow-md shadow-blue-900/50"
                                    : "text-slate-400 hover:bg-slate-800 hover:text-white"
                            }`}
                        >
                            {item.label}
                        </button>
                    ))}
                </nav>
            </aside>

            {/* Main Area */}
            <div className="flex min-w-0 flex-1 flex-col">
                <header className="flex h-16 items-center justify-between border-b border-slate-800 bg-slate-950/80 px-4 backdrop-blur-xl sm:px-6">
                    <div className="flex items-center gap-3">
                        <Link to="/" className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-sm font-bold text-white md:hidden">
                            ✦
                        </Link>
                        <h1 className="text-base font-bold text-white sm:text-lg">Student Dashboard</h1>
                    </div>
                    <div className="flex items-center gap-3 sm:gap-4">
                        <span className="hidden text-sm text-slate-400 sm:inline">
                            {currentUser?.name || "Student"}
                            {currentUser?.department ? ` • ${currentUser.department}` : ""}
                        </span>
                        <button
                            type="button"
                            onClick={handleLogout}
                            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 sm:px-4 sm:py-2 cursor-pointer"
                        >
                            Logout
                        </button>
                    </div>
                </header>

                {/* Mobile Navigation Bar */}
                <nav className="flex gap-2 overflow-x-auto border-b border-slate-800 bg-slate-900/50 px-4 py-2.5 md:hidden">
                    {NAV_ITEMS.map((item) => (
                        <button
                            key={item.id}
                            onClick={() => setActiveTab(item.id)}
                            className={`shrink-0 rounded-lg px-3.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                                activeTab === item.id
                                    ? "bg-blue-600 text-white shadow-md shadow-blue-900/50"
                                    : "border border-slate-800 bg-slate-950 text-slate-400 hover:text-white"
                            }`}
                        >
                            {item.label}
                        </button>
                    ))}
                </nav>

                <main className="mx-auto w-full max-w-6xl space-y-6 p-4 sm:p-6">
                    {/* Stat Cards */}
                    <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        {stats.map((stat) => (
                            <div
                                key={stat.label}
                                className="rounded-2xl border border-slate-800 bg-slate-900/50 p-5"
                            >
                                <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                                    {stat.label}
                                </p>
                                <p className={`mt-2 text-3xl font-bold ${stat.color}`}>
                                    {stat.value}
                                </p>
                            </div>
                        ))}
                    </section>

                    {activeTab === "personal" ? (
                        <PersonalDocsSection
                            docs={personalDocs}
                            setDocs={setPersonalDocs}
                            loading={loading}
                            searchQuery={searchQuery}
                            setSearchQuery={setSearchQuery}
                            onSelect={setSelectedItem}
                        />
                    ) : (
                        <section className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6">
                            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                                <div>
                                    <h2 className="text-lg font-bold text-white">
                                        {NAV_ITEMS.find((i) => i.id === activeTab)?.label || "Notices"}
                                    </h2>
                                    <p className="mt-1 text-sm text-slate-400">
                                        Verified academic notices, schedules, and deadlines.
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
                            ) : filteredNotices.length === 0 ? (
                                <p className="mt-6 text-sm text-slate-400">
                                    No published notices found.
                                </p>
                            ) : (
                                <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
                                    {filteredNotices.map((item) => {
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
                                                            {item.category || "General"}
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
                                                        onClick={() => setSelectedItem(item)}
                                                        className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-blue-500 cursor-pointer"
                                                    >
                                                        View Details
                                                    </button>
                                                    <AddToCalendarButton item={item} />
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
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </section>
                    )}
                </main>
            </div>

            <NoticeDetailModal
                item={selectedItem}
                onClose={() => setSelectedItem(null)}
            />
        </div>
    );
};

export default StudentDashboard;
