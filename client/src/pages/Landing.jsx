import { useState } from "react";
import { Link } from "react-router-dom";

const Landing = () => {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-slate-950 font-sans text-slate-300">
      
      {/* 1. NAVBAR */}
      <nav className="sticky top-0 z-50 border-b border-slate-800 bg-slate-950/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6">
          <Link to="/" className="flex items-center gap-3" onClick={() => setMenuOpen(false)}>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-lg font-bold text-white shadow-lg shadow-blue-900/50">
              ✦
            </div>
            <span className="text-xl font-bold tracking-tight text-white sm:text-2xl">
              Info<span className="text-blue-500">Pilot</span>
            </span>
          </Link>

          <div className="hidden items-center gap-8 lg:flex">
            <a href="#features" className="text-sm font-medium text-slate-300 transition hover:text-white">Features</a>
            <a href="#how-it-works" className="text-sm font-medium text-slate-300 transition hover:text-white">How It Works</a>
          </div>

          <div className="hidden items-center gap-4 sm:flex">
            <Link to="/login" className="text-sm font-medium text-slate-300 transition hover:text-white">
              Student Login
            </Link>
            <Link to="/login" className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-900/50 transition hover:bg-blue-500">
              Teacher Access
            </Link>
          </div>

          <button onClick={() => setMenuOpen(!menuOpen)} className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-800 text-xl text-slate-300 transition hover:bg-slate-800 sm:hidden">
            {menuOpen ? "✕" : "☰"}
          </button>
        </div>

        {menuOpen && (
          <div className="border-t border-slate-800 bg-slate-950/95 px-4 py-5 backdrop-blur-xl sm:hidden">
            <div className="flex flex-col gap-5">
              <a href="#features" onClick={() => setMenuOpen(false)} className="font-medium text-slate-300">Features</a>
              <a href="#how-it-works" onClick={() => setMenuOpen(false)} className="font-medium text-slate-300">How It Works</a>
              <hr className="border-slate-800" />
              <Link to="/login" className="rounded-lg border border-slate-800 bg-slate-900 py-3 text-center font-semibold text-slate-200">Student Login</Link>
              <Link to="/login" className="rounded-lg bg-blue-600 py-3 text-center font-semibold text-white">Teacher Access</Link>
            </div>
          </div>
        )}
      </nav>

      {/*  HERO SECTION */}
      <section className="relative overflow-hidden pt-16 sm:pt-24 lg:pt-32">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="lg:grid lg:grid-cols-12 lg:gap-16">
            
            {/* Hero Text content */}
            <div className="text-center lg:col-span-6 lg:text-left">
              <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl md:text-6xl">
                Turn Unstructured <br className="hidden lg:block" />
                <span className="text-blue-500">Academic Notices</span> <br className="hidden lg:block" />
                into Actionable Data.
              </h1>
              <p className="mx-auto mt-6 max-w-2xl text-lg text-slate-400 lg:mx-0">
                InfoPilot uses advanced OCR to automatically extract dates, venues, and deadlines from college circulars, PDFs, and WhatsApp screenshots. Stay organized and never miss a deadline.
              </p>
              
              <div className="mt-10 flex flex-col justify-center gap-4 sm:flex-row lg:justify-start">
                <Link to="/login" className="flex items-center justify-center rounded-lg bg-blue-600 px-8 py-3.5 text-base font-semibold text-white shadow-lg shadow-blue-900/50 transition hover:bg-blue-500">
                  Student Portal
                </Link>
                <Link to="/login" className="flex items-center justify-center rounded-lg border border-slate-700 bg-slate-900 px-8 py-3.5 text-base font-semibold text-slate-200 transition hover:bg-slate-800">
                  Teacher & Admin Access
                </Link>
              </div>
            </div>

            {/* Hero Visual Mockup */}
            <div className="relative mt-16 sm:mt-24 lg:col-span-6 lg:mt-0">
              <div className="relative mx-auto w-full rounded-2xl border border-slate-700 bg-slate-900/50 p-2 shadow-2xl backdrop-blur-sm sm:max-w-md lg:max-w-none">
                <div className="relative h-64 sm:h-80 w-full overflow-hidden rounded-xl border border-slate-800 bg-slate-950 flex flex-col">
                  {/* Mock Window Header */}
                  <div className="flex h-8 items-center border-b border-slate-800 bg-slate-900 px-4 gap-2">
                    <div className="h-3 w-3 rounded-full bg-slate-700"></div>
                    <div className="h-3 w-3 rounded-full bg-slate-700"></div>
                    <div className="h-3 w-3 rounded-full bg-slate-700"></div>
                  </div>
                  {/* Mock Window Content */}
                  <div className="flex-1 p-6 space-y-4">
                    <div className="h-6 w-1/3 rounded bg-blue-500/20"></div>
                    <div className="h-4 w-3/4 rounded bg-slate-800"></div>
                    <div className="h-4 w-1/2 rounded bg-slate-800"></div>
                    <div className="mt-8 grid grid-cols-2 gap-4">
                      <div className="h-20 rounded-lg border border-slate-800 bg-slate-900"></div>
                      <div className="h-20 rounded-lg border border-blue-900/30 bg-blue-500/10"></div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            
          </div>
        </div>
      </section>

     {/*  FEATURES SECTION */}
      <section id="features" className="py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              Everything you need to stay organized
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-lg text-slate-400">
              InfoPilot takes the manual work out of reading academic circulars and tracking deadlines.
            </p>
          </div>

          <div className="mt-16 grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-4">
            {/* Feature 1 */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-8 shadow-sm transition hover:bg-slate-800/80">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-blue-500/10 text-xl text-blue-500">📄</div>
              <h3 className="mb-2 text-lg font-bold text-white">Smart OCR Extraction</h3>
              <p className="text-sm text-slate-400">Instantly pull event dates, times, and venues from uploaded images, PDFs, and screenshots.</p>
            </div>
            {/* Feature 2 */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-8 shadow-sm transition hover:bg-slate-800/80">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-blue-500/10 text-xl text-blue-500">👥</div>
              <h3 className="mb-2 text-lg font-bold text-white">Role-Based Portals</h3>
              <p className="text-sm text-slate-400">Dedicated dashboards for students to track personal tasks and teachers to publish official notices.</p>
            </div>
            {/* Feature 3 */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-8 shadow-sm transition hover:bg-slate-800/80">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-blue-500/10 text-xl text-blue-500">🔔</div>
              <h3 className="mb-2 text-lg font-bold text-white">Automated Reminders</h3>
              <p className="text-sm text-slate-400">Get timely email notifications for approaching assignment deadlines and upcoming exams.</p>
            </div>
            {/* Feature 4 */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-8 shadow-sm transition hover:bg-slate-800/80">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-blue-500/10 text-xl text-blue-500">📅</div>
              <h3 className="mb-2 text-lg font-bold text-white">Seamless Integrations</h3>
              <p className="text-sm text-slate-400">Sync confirmed academic events directly to your Google Calendar and open venues in Google Maps.</p>
            </div>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS SECTION */}
      <section id="how-it-works" className="border-t border-slate-800 bg-slate-900/20 py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-extrabold tracking-tight text-white">How InfoPilot Works</h2>
          </div>
          
          <div className="grid grid-cols-1 gap-12 md:grid-cols-4 relative">
            {/* Connecting Line (Hidden on mobile) */}
            <div className="hidden md:block absolute top-6 left-[10%] right-[10%] h-0.5 bg-slate-800"></div>

            {/* Step 1 */}
            <div className="relative flex flex-col items-center text-center">
              <div className="z-10 flex h-12 w-12 items-center justify-center rounded-full bg-blue-600 text-xl font-bold text-white shadow-lg shadow-blue-900/50  outline-slate-950">1</div>
              <h4 className="mt-6 text-lg font-bold text-white">Upload</h4>
              <p className="mt-2 text-sm text-slate-400">Drop a PDF circular or a WhatsApp screenshot into the platform.</p>
            </div>
            
            {/* Step 2 */}
            <div className="relative flex flex-col items-center text-center">
              <div className="z-10 flex h-12 w-12 items-center justify-center rounded-full bg-slate-800 text-xl font-bold text-white  outline-slate-950 border border-slate-700">2</div>
              <h4 className="mt-6 text-lg font-bold text-white">Extract</h4>
              <p className="mt-2 text-sm text-slate-400">The intelligent engine identifies dates, deadlines, and important instructions.</p>
            </div>

            {/* Step 3 */}
            <div className="relative flex flex-col items-center text-center">
              <div className="z-10 flex h-12 w-12 items-center justify-center rounded-full bg-slate-800 text-xl font-bold text-white  outline-slate-950 border border-slate-700">3</div>
              <h4 className="mt-6 text-lg font-bold text-white">Verify</h4>
              <p className="mt-2 text-sm text-slate-400">Teachers publish official notices, or students save personal details to their dashboard.</p>
            </div>

            {/* Step 4 */}
            <div className="relative flex flex-col items-center text-center">
              <div className="z-10 flex h-12 w-12 items-center justify-center rounded-full bg-slate-800 text-xl font-bold text-white  outline-slate-950 border border-slate-700">4</div>
              <h4 className="mt-6 text-lg font-bold text-white">Stay Updated</h4>
              <p className="mt-2 text-sm text-slate-400">Get automatic email reminders and sync everything to Google Calendar.</p>
            </div>
          </div>
        </div>
      </section>    

      {/* FOOTER */}
      <footer className="border-t border-slate-800 bg-slate-950 py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 flex flex-col items-center justify-between gap-6 md:flex-row">
          
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white font-bold">✦</div>
            <span className="text-xl font-bold tracking-tight text-white">
              Info<span className="text-blue-500">Pilot</span>
            </span>
          </div>

          <p className="text-sm text-slate-500 text-center md:text-left">
            An Intelligent Academic Information Extraction and Management System.
          </p>

          <div className="text-sm text-slate-500">
            &copy; 2026 InfoPilot.
          </div>

        </div>
      </footer>

    </div>
  );
}

export default Landing;