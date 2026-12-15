import { useState } from "react";
import axios from "axios";

const DEPARTMENTS = ["MCA", "MBA"];

// Post-OAuth Profile Completion Modal
const CompleteProfileModal = ({ isOpen, user, onComplete, onClose }) => {
    const [collegeId, setCollegeId] = useState(user?.collegeId || "");
    const [department, setDepartment] = useState(user?.department || "");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    if (!isOpen || !user) return null;

    // Save Remaining Academic Details & Password
    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");

        if (!collegeId.trim() || !department.trim()) {
            setError("Please enter both your College ID and Department.");
            return;
        }

        if (password.length < 6) {
            setError("Password must be at least 6 characters long.");
            return;
        }

        if (password !== confirmPassword) {
            setError("Passwords do not match.");
            return;
        }

        try {
            setLoading(true);
            const res = await axios.patch(
                `${import.meta.env.VITE_BASE_URL}/auth/complete-profile`,
                {
                    collegeId: collegeId.trim(),
                    department: department.trim(),
                    password,
                },
                { withCredentials: true }
            );

            if (res.data?.success) {
                onComplete?.(res.data.user);
            } else {
                setError(res.data?.message || "Could not complete registration.");
            }
        } catch (err) {
            setError(
                err.response?.data?.message || "Something went wrong. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 px-4 py-6 font-sans text-slate-300 backdrop-blur-md"
            role="dialog"
            aria-modal="true"
            aria-labelledby="complete-profile-title"
        >
            <div className="relative w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900/95 p-8 shadow-2xl backdrop-blur-xl">
                {/* Header */}
                <div className="mb-6 flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-lg font-bold text-white shadow-lg shadow-blue-900/50">
                            ✦
                        </div>
                        <div>
                            <span className="inline-block rounded-full border border-blue-500/30 bg-blue-500/10 px-2.5 py-0.5 text-xs font-medium capitalize text-blue-400">
                                {user.role || "student"} account
                            </span>
                            <h3
                                id="complete-profile-title"
                                className="mt-2 text-xl font-bold tracking-tight text-white"
                            >
                                Complete your registration
                            </h3>
                            <p className="mt-1 text-sm text-slate-400">
                                Add your academic details and set a password for your{" "}
                                <span className="font-semibold text-white">
                                    Info<span className="text-blue-500">Pilot</span>
                                </span>{" "}
                                account.
                            </p>
                        </div>
                    </div>

                    {onClose && (
                        <button
                            type="button"
                            onClick={onClose}
                            aria-label="Close modal"
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-800 bg-slate-950/60 text-sm text-slate-400 transition hover:bg-slate-800 hover:text-white cursor-pointer"
                        >
                            ✕
                        </button>
                    )}
                </div>

                {/* Google Account Summary */}
                <div className="mb-5 flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/80 px-4 py-3">
                    <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-white">
                            {user.name}
                        </p>
                        <p className="truncate text-xs text-slate-400">{user.email}</p>
                    </div>
                    <span className="ml-3 shrink-0 rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] font-medium text-slate-400">
                        Google Verified
                    </span>
                </div>

                {error && (
                    <div className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-sm text-red-400">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <label className="mb-1 block text-sm font-medium text-slate-300">
                                {user.role === "faculty" ? "Faculty ID" : "College ID"}
                            </label>
                            <input
                                type="text"
                                value={collegeId}
                                onChange={(e) => setCollegeId(e.target.value)}
                                placeholder={
                                    user.role === "faculty" ? "FAC-204" : "Roll No."
                                }
                                required
                                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-2.5 text-sm text-white placeholder-slate-500 transition focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                            />
                        </div>

                        <div>
                            <label className="mb-1 block text-sm font-medium text-slate-300">
                                Department
                            </label>
                            <select
                                value={department}
                                onChange={(e) => setDepartment(e.target.value)}
                                required
                                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-2.5 text-sm text-white transition focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                            >
                                <option value="">Select...</option>
                                {DEPARTMENTS.map((dept) => (
                                    <option key={dept} value={dept}>
                                        {dept}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div>
                        <div className="mb-1 flex items-center justify-between">
                            <label className="text-sm font-medium text-slate-300">
                                Set Password
                            </label>
                            <button
                                type="button"
                                onClick={() => setShowPassword((prev) => !prev)}
                                className="text-xs font-medium text-blue-400 transition hover:text-blue-300 cursor-pointer"
                            >
                                {showPassword ? "Hide" : "Show"}
                            </button>
                        </div>
                        <input
                            type={showPassword ? "text" : "password"}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Minimum 6 characters"
                            minLength={6}
                            required
                            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-2.5 text-sm text-white placeholder-slate-500 transition focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                        />
                    </div>

                    <div>
                        <label className="mb-1 block text-sm font-medium text-slate-300">
                            Confirm Password
                        </label>
                        <input
                            type={showPassword ? "text" : "password"}
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            placeholder="Re-enter password"
                            minLength={6}
                            required
                            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-2.5 text-sm text-white placeholder-slate-500 transition focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="mt-2 w-full rounded-lg bg-blue-600 py-3 text-sm font-semibold text-white shadow-md shadow-blue-900/50 transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
                    >
                        {loading ? "Saving details..." : "Complete Registration"}
                    </button>
                </form>
            </div>
        </div>
    );
};

export default CompleteProfileModal;
