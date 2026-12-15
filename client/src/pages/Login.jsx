import { Link, useNavigate } from "react-router-dom";
import { useGoogleLogin } from '@react-oauth/google';
import { useState } from "react";
import axios from 'axios'
import CompleteProfileModal from "../components/CompleteProfileModal";

const Login = () => {
    const navigate = useNavigate()
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [loginError, setLoginError] = useState('')
    const [loading, setLoading] = useState(false)
    const [googleUser, setGoogleUser] = useState(null)
    const [showProfileModal, setShowProfileModal] = useState(false)

    // Role-Based Redirect Helper
    const redirectByRole = (user) => {
        if (user?.role === "faculty" || user?.role === "admin") {
            navigate("/teacher/dashboard")
        } else {
            navigate("/student/dashboard")
        }
    }

    // Manual Email & Password Login
    const handleLogin = async (e) => {
        e.preventDefault()
        setLoginError('')
        try {
            setLoading(true)
            const res = await axios.post(
                `${import.meta.env.VITE_BASE_URL}/auth/login`,
                { emailId: email, password },
                { withCredentials: true }
            )
            if (res.data?.user) {
                localStorage.setItem("user", JSON.stringify(res.data.user))
                redirectByRole(res.data.user)
            }
        } catch (err) {
            setLoginError(err.response?.data?.error || err.response?.data?.message || "Login failed")
        } finally {
            setLoading(false)
        }
    }

    // Google OAuth Login
    const handleGoogleLogin = useGoogleLogin({
        onSuccess: async (response) => {
            try {
                const res = await axios.post(`${import.meta.env.VITE_BASE_URL}/auth/google`, {
                    token: response.access_token
                },
                    {
                        withCredentials: true // This tells the browser it's okay to accept the backend's cookie
                    })
                if (res.data?.needsProfileCompletion) {
                    setGoogleUser(res.data.user)
                    setShowProfileModal(true)
                } else {
                    if (res.data?.user) {
                        localStorage.setItem("user", JSON.stringify(res.data.user))
                    }
                    redirectByRole(res.data?.user)
                }
            } catch (err) {
                console.error("Login Failed", err.response?.data?.message || err.message)
            }
        },
        onError: () => console.log("Login Failed")
    })


    return (
        <div className="flex min-h-screen items-center justify-center bg-slate-950 px-4 font-sans text-slate-300">

            {/* Back to Home */}
            <Link to="/" className="absolute left-6 top-6 text-sm font-medium text-slate-400 transition hover:text-white flex items-center gap-2">
                <span>←</span> Back to Home
            </Link>

            <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900/50 p-8 shadow-2xl backdrop-blur-xl">
                <div className="text-center mb-8">
                    <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-blue-600 text-2xl font-bold text-white shadow-lg shadow-blue-900/50">
                        ✦
                    </div>
                    <h2 className="text-2xl font-bold text-white">Welcome back</h2>
                    <p className="mt-2 text-sm text-slate-400">Sign in to your InfoPilot account</p>
                </div>

                {loginError && (
                    <div className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-sm text-red-400">
                        {loginError}
                    </div>
                )}

                <form onSubmit={handleLogin} className="space-y-5">
                    <div>
                        <label className="mb-1 block text-sm font-medium text-slate-300">Email Address</label>
                        <input
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            type="email"
                            placeholder="you@college.edu"
                            required
                            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-2.5 text-white focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                        />
                    </div>

                    <div>
                        <label className="mb-1 block text-sm font-medium text-slate-300">Password</label>
                        <input
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            type="password"
                            placeholder="••••••••"
                            required
                            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-2.5 text-white focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full rounded-lg bg-blue-600 py-3 text-sm font-semibold text-white shadow-md shadow-blue-900/50 transition hover:bg-blue-500 disabled:opacity-60 cursor-pointer"
                    >
                        {loading ? "Signing In..." : "Sign In"}
                    </button>
                </form>
                <div className="my-6 flex items-center">
                    <div className="grow border-t border-slate-700"></div>
                    <span className="mx-4 text-xs text-slate-500 uppercase tracking-widest">Or</span>
                    <div className="grow border-t border-slate-700"></div>
                </div>

                {/* Google OAuth  */}

                <button
                    type="button"
                    onClick={() => handleGoogleLogin()}
                    className="flex w-full items-center justify-center gap-3 rounded-lg border border-slate-700 bg-slate-800 py-3 text-sm font-semibold text-white transition hover:bg-slate-700 cursor-pointer"
                >
                    <svg className="h-5 w-5" viewBox="0 0 24 24">
                        <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                        <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                        <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                        <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                    </svg>
                    Continue with Google
                </button>



                <p className="mt-8 text-center text-sm text-slate-400">
                    Don't have an account? <Link to="/register" className="font-semibold text-blue-400 hover:text-blue-300">Sign up</Link>
                </p>




            </div>

            <CompleteProfileModal
                isOpen={showProfileModal}
                user={googleUser}
                onComplete={(updatedUser) => {
                    setShowProfileModal(false)
                    if (updatedUser) {
                        localStorage.setItem("user", JSON.stringify(updatedUser))
                    }
                    redirectByRole(updatedUser)
                }}
                onClose={() => setShowProfileModal(false)}
            />
        </div>
    );
};

export default Login;