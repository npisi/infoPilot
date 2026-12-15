import { Link, useNavigate } from "react-router-dom";
import { useGoogleLogin } from "@react-oauth/google";
import { useState } from "react";
import axios from "axios";
import CompleteProfileModal from "../components/CompleteProfileModal";

const Register = () => {
    const navigate = useNavigate();
    const [googleUser, setGoogleUser] = useState(null);
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [fullName, setFullName] = useState("");
    const [collegeId, setCollegeId] = useState("");
    const [department, setDepartment] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const [showProfileModal, setShowProfileModal] = useState(false);

    // Manual Account Registration
    const handleRegister = async (e) => {
        e.preventDefault();
        setError("");

        try {
            setLoading(true);
            const res = await axios.post(`${import.meta.env.VITE_BASE_URL}/auth/signup`, {
                fullName,
                emailId: email,
                password,
                collegeId,
                department
            },
                {
                    withCredentials: true
                })
            if (res.status === 201 || res.status === 200) {
                navigate("/login");
            }
        } catch (err) {
            const msg = err.response?.data?.message || "Registration failed. Please try again.";
            setError(msg);
            console.error("Registration Failed", msg);
        } finally {
            setLoading(false);
        }
    }

    // Google OAuth Sign Up
    const handleGoogleLogin = useGoogleLogin({
        onSuccess: async (response) => {
            try {
                const res = await axios.post(`${import.meta.env.VITE_BASE_URL}/auth/google`, {
                    token: response.access_token
                },
                    {
                        withCredentials: true
                    })
                if (res.data?.needsProfileCompletion) {
                    setGoogleUser(res.data.user)
                    setShowProfileModal(true)
                } else {
                    navigate("/")
                }
            } catch (err) {
                console.error("Login Failed", err.response?.data?.message || err.message)
            }
        },
        onError: () => console.log("Login Failed")
    })

    return (
        <div className="flex min-h-screen items-center justify-center bg-slate-950 px-4 py-12 font-sans text-slate-300">

            <Link to="/" className="absolute left-6 top-6 text-sm font-medium text-slate-400 transition hover:text-white flex items-center gap-2">
                <span>←</span> Back to Home
            </Link>

            <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900/50 p-8 shadow-2xl backdrop-blur-xl">
                <div className="text-center mb-8">
                    <h2 className="text-2xl font-bold text-white">Create an account</h2>
                    <p className="mt-2 text-sm text-slate-400">Join InfoPilot to manage your academic schedule</p>
                </div>

                {error && (
                    <div className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-sm text-red-400">
                        {error}
                    </div>
                )}

                <form onSubmit={handleRegister} className="space-y-4">
                    <div>
                        <label className="mb-1 block text-sm font-medium text-slate-300">Full Name</label>
                        <input
                            type="text"
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                            placeholder="John Doe"
                            required
                            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-2 text-white focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                        />
                    </div>

                    <div>
                        <label className="mb-1 block text-sm font-medium text-slate-300">Email Address</label>
                        <input
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="you@college.edu"
                            required
                            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-2 text-white focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                        />
                    </div>

                    <div>
                        <label className="mb-1 block text-sm font-medium text-slate-300">Password</label>
                        <input
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="••••••••"
                            minLength={6}
                            required
                            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-2 text-white focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="mb-1 block text-sm font-medium text-slate-300">College ID</label>
                            <input
                                value={collegeId}
                                onChange={(e) => setCollegeId(e.target.value)}
                                type="text"
                                placeholder="Roll No."
                                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-2 text-white focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                            />
                        </div>

                        <div>
                            <label className="mb-1 block text-sm font-medium text-slate-300">Department</label>
                            <select
                                value={department}
                                onChange={(e) => setDepartment(e.target.value)}
                                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-2 text-white focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                            >
                                <option value="">Select...</option>
                                <option value="MCA">MCA</option>
                                <option value="MBA">MBA</option>
                            </select>
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="mt-2 w-full rounded-lg bg-blue-600 py-3 text-sm font-semibold text-white shadow-md shadow-blue-900/50 transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
                    >
                        {loading ? "Creating Account..." : "Create Account"}
                    </button>
                </form>

                <div className="my-6 flex items-center">
                    <div className="grow border-t border-slate-700"></div>
                    <span className="mx-4 text-xs text-slate-500 uppercase tracking-widest">Or</span>
                    <div className="grow border-t border-slate-700"></div>
                </div>

                {/* Google OAuth Button Placeholder */}
                <button
                    type="button"
                    onClick={() => handleGoogleLogin()}
                    className="flex w-full items-center justify-center gap-3 cursor-pointer rounded-lg border border-slate-700 bg-slate-800 py-3 text-sm font-semibold text-white transition hover:bg-slate-700">
                    <svg className="h-5 w-5" viewBox="0 0 24 24">
                        <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                        <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                        <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                        <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                    </svg>
                    Sign up with Google
                </button>

                <p className="mt-8 text-center text-sm text-slate-400">
                    Already have an account? <Link to="/login" className="font-semibold text-blue-400 hover:text-blue-300">Sign in</Link>
                </p>
            </div>

            <CompleteProfileModal
                isOpen={showProfileModal}
                user={googleUser}
                onComplete={() => {
                    setShowProfileModal(false)
                    navigate("/")
                }}
                onClose={() => setShowProfileModal(false)}
            />
        </div>
    );
};

export default Register;