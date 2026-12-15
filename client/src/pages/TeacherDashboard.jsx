import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import UploadNoticeCard from "../components/UploadNoticeCard";
import ReportsSection from "../components/ReportsSection";

// Faculty Portal (Upload, Review, Publish & Reports)
const TeacherDashboard = () => {
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState("overview");
    const [notices, setNotices] = useState([]);
    const [actionError, setActionError] = useState("");
    const [currentUser] = useState(() => {
        try {
            return JSON.parse(localStorage.getItem("user") || "{}");
        } catch {
            return {};
        }
    });

    // Fetch All Notices
    useEffect(() => {
        const fetchNotices = async () => {
            try {
                const res = await axios.get(`${import.meta.env.VITE_BASE_URL}/notices`, {
                    withCredentials: true,
                });
                if (Array.isArray(res.data?.notices)) {
                    setNotices(res.data.notices);
                }
            } catch {
                // ignore if unauthenticated or offline
            }
        };
        fetchNotices();
    }, []);

    // Delete Notice
    const handleDeleteNotice = async (id) => {
        setActionError("");
        try {
            await axios.delete(`${import.meta.env.VITE_BASE_URL}/notices/${id}`, {
                withCredentials: true,
            });
            setNotices((prev) => prev.filter((n) => n._id !== id));
        } catch (err) {
            setActionError(
                err.response?.data?.message || "Failed to delete notice."
            );
        }
    };

    // Logout
    const handleLogout = async () => {
        try {
            await axios.post(
                `${import.meta.env.VITE_BASE_URL}/auth/logout`,
                {},
                { withCredentials: true }
            );
        } catch {
            // redirect even if cookie already expired
        } finally {
            localStorage.removeItem("user");
            navigate("/login");
        }
    };

    const navItems = [
        { id: "overview", label: "Overview" },
        { id: "upload", label: "Upload Notice" },
        { id: "pending", label: "Pending Reviews" },
        { id: "published", label: "Published Notices" },
        { id: "reports", label: "Reports" },
    ];

    const stats = [
        { label: "Total Uploaded", value: notices.length, color: "text-white" },
        {
            label: "Pending Review",
            value: notices.filter((n) => n.status === "pending review").length,
            color: "text-amber-400",
        },
        {
            label: "Published Notices",
            value: notices.filter((n) => n.status === "published").length,
            color: "text-emerald-400",
        },
        {
            label: "Upcoming Events",
            value: notices.filter(
                (n) => n.extractedDetails?.documentType === "event" || n.category === "Event"
            ).length,
            color: "text-blue-400",
        },
    ];

    const visibleNotices =
        activeTab === "pending"
            ? notices.filter((n) => n.status === "pending review")
            : activeTab === "published"
                ? notices.filter((n) => n.status === "published")
                : notices;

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
                    {navItems.map((item) => (
                        <button
                            key={item.id}
                            onClick={() => setActiveTab(item.id)}
                            className={`w-full rounded-lg px-4 py-2.5 text-left text-sm font-medium transition cursor-pointer ${activeTab === item.id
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
                {/* Top Bar */}
                <header className="flex h-16 items-center justify-between border-b border-slate-800 bg-slate-950/80 px-4 backdrop-blur-xl sm:px-6">
                    <div className="flex items-center gap-3">
                        <Link to="/" className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-sm font-bold text-white md:hidden">
                            ✦
                        </Link>
                        <h1 className="text-base font-bold text-white sm:text-lg">Faculty Dashboard</h1>
                    </div>
                    <div className="flex items-center gap-3 sm:gap-4">
                        <span className="hidden text-sm text-slate-400 sm:inline">
                            {currentUser?.name || "Faculty"}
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
                    {navItems.map((item) => (
                        <button
                            key={item.id}
                            onClick={() => setActiveTab(item.id)}
                            className={`shrink-0 rounded-lg px-3.5 py-1.5 text-xs font-medium transition cursor-pointer ${activeTab === item.id
                                ? "bg-blue-600 text-white shadow-md shadow-blue-900/50"
                                : "border border-slate-800 bg-slate-950 text-slate-400 hover:text-white"
                                }`}
                        >
                            {item.label}
                        </button>
                    ))}
                </nav>

                {/* Workspace Content */}
                <main className="mx-auto w-full max-w-6xl space-y-6 p-4 sm:p-6">
                    {activeTab === "overview" && (
                        <>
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
                            <UploadNoticeCard />
                        </>
                    )}

                    {activeTab === "upload" && <UploadNoticeCard />}

                    {activeTab === "reports" && <ReportsSection />}

                    {(activeTab === "overview" || activeTab === "pending" || activeTab === "published") && (
                        <section className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6">
                            <h2 className="text-lg font-bold text-white">
                                {activeTab === "pending"
                                    ? "Pending Reviews"
                                    : activeTab === "published"
                                        ? "Published Notices"
                                        : "Recent Notices"}
                            </h2>

                            {actionError && (
                                <div className="mt-3 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2 text-xs text-red-400">
                                    {actionError}
                                </div>
                            )}

                            {visibleNotices.length === 0 ? (
                                <p className="mt-2 text-sm text-slate-400">
                                    No notices found in this section yet.
                                </p>
                            ) : (
                                <div className="mt-4 divide-y divide-slate-800">
                                    {visibleNotices.map((notice) => (
                                        <div
                                            key={notice._id}
                                            className="flex flex-wrap items-center justify-between gap-3 py-3"
                                        >
                                            <div>
                                                <p className="text-sm font-semibold text-white">
                                                    {notice.title}
                                                </p>
                                                <p className="text-xs text-slate-400">
                                                    {notice.category} • {notice.status}
                                                </p>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <Link
                                                    to={`/teacher/analyze/${notice._id}`}
                                                    className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-semibold text-blue-400 transition hover:border-blue-500 hover:text-white"
                                                >
                                                    Review & Edit
                                                </Link>
                                                <button
                                                    type="button"
                                                    onClick={() => handleDeleteNotice(notice._id)}
                                                    className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs font-semibold text-red-400 transition hover:bg-red-500/20 cursor-pointer"
                                                >
                                                    Delete
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </section>
                    )}
                </main>
            </div>
        </div>
    );
};

export default TeacherDashboard;