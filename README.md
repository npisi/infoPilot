<div align="center">

# ✦ InfoPilot

**Intelligent Academic Information Extraction & Management System**

Turn unstructured college circulars, exam timetables, assignment PDFs, and WhatsApp screenshots into verified, structured schedules—with automated email alerts, smart venue maps, and direct Google Calendar sync.

![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=flat-square&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-Express_5-339933?style=flat-square&logo=node.js&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?style=flat-square&logo=mongodb&logoColor=white)
![Gemini AI](https://img.shields.io/badge/AI-Gemini_%2B_OpenRouter-4285F4?style=flat-square&logo=google&logoColor=white)

</div>

---

## Overview

Academic notices are frequently shared as scanned PDFs, complex multi-table circulars, or phone screenshots with merged cells—forcing students to manually read through them for exam dates, deadlines, and rooms. **InfoPilot** automates this entire workflow with a role-based portal for **Faculty** and **Students**:

- **Faculty** upload official notices, review/edit the AI-extracted fields side-by-side with the original document, publish department-scoped circulars, and export analytics/attendance reports as PDF.
- **Students** see verified notices for their department, manage private **Personal Docs** in a separate collection, open mappable venues in Google Maps, receive automated email reminders, and sync full multi-day exam timetables directly to Google Calendar.

---

## Key Features

### 1. Multi-Tier Document Extraction Pipeline
- **Format Support**: Handles `.jpg`, `.jpeg`, `.png`, `.webp`, `.pdf`, `.doc`, and `.docx` uploads (up to 10 MB via `multer` into private `server/uploads/`).
- **Local Preprocessing & OCR**: Uses `sharp` (auto-rotate, grayscale, normalize, sharpen, resize) + `tesseract.js` for image OCR, `pdf-parse` for text-layer PDFs (with scanned-PDF detection), and `mammoth` for Word documents.
- **Vision + Structured JSON AI**:
  - **Primary**: Direct `@google/genai` multi-model failover (`gemini-3.5-flash-lite` → `gemini-3.6-flash` → `gemini-3.8-flash`) with strict JSON schema output and compressed in-memory JPEG attachments (`1024px`).
  - **Secondary Backup**: OpenRouter (`openrouter/free`) with latency routing, automatic code-fence stripping, and UTC-safe date sanitization.
  - **Offline Fallback**: Falls back to local OCR text cleanly if both cloud providers are unavailable.

### 2. Faculty Portal
- **Upload & Review (`DocumentAnalysis`)**: Side-by-side raw OCR text and structured editor (`eventName`, `documentType`, `primaryDate`, `startTime`, `endTime`, `venue`, interactive `timetable[]` rows, and `instructions`) plus protected **View Original** file streaming.
- **Department Analytics & PDF Reports (`ReportsSection`)**: Live document-type bar chart, publish-rate SVG donut chart, email delivery audit (`publishEmailSent`, `deadlineReminderSent`), enrolled student roster, and one-click printable **PDF Report** export.

### 3. Student Portal
- **Department-Scoped Official Notices**: Students only see `published` notices belonging to their own `department`.
- **Private Personal Docs (`PersonalDoc` Collection)**: Upload personal screenshots/PDFs directly in-dashboard—auto-parsed without needing a separate review screen, stored privately per user.
- **Direct Google Calendar Sync (`AddToCalendarButton`)**: Uses Google Calendar REST API (`events.insert`) to add single deadlines or **all exam rows in a multi-day timetable** in one click.
- **Smart Google Maps Links**: Automatically filters out internal campus rooms (`Lab 1&2, Lab 3&4`, `Room 304`, `Seminar Hall 2`, `Online`) and shows **Open in Maps** only for mappable external locations or Maps URLs.

### 4. Authentication & Automated Notifications
- **Auth & Profile Completion**: Email/password (`bcrypt` + HTTP-only JWT cookies) and Google OAuth (`@react-oauth/google`), with automatic role assignment via `FacultyEmail` allowlist and a post-OAuth `CompleteProfileModal` for `collegeId`, `department`, and password setup.
- **Instant Publish Alerts & 24h Cron Reminders**:
  - `nodemailer` (Gmail SMTP) emails department students (`bcc`) when an official notice is published.
  - `node-cron` checks daily at `08:00` for upcoming `primaryDate` deadlines within 24 hours across both `Notice` and enabled `PersonalDoc` records, using boolean flags to prevent duplicate sends.

---

## System Architecture

```mermaid
flowchart LR
    U["Client (React + Vite + Tailwind)"] -->|JWT Cookie / Axios| API["Express 5 REST API"]
    API -->|Multer Private Storage| FS["server/uploads/"]
    API -->|PDF / DOCX / Image| EXT["textExtractor.js (sharp + tesseract / pdf-parse / mammoth)"]
    EXT -->|Text / Vision Base64| AI["infoParser.js (Gemini -> OpenRouter -> Fallback)"]
    AI -->|Structured JSON| DB[("MongoDB (User, Notice, PersonalDoc, FacultyEmail)")]
    API -->|Publish Alert| MAIL["emailService.js (Nodemailer)"]
    CRON["reminderScheduler.js (node-cron 8 AM)"] -->|24h Deadlines| MAIL
    U -->|OAuth Calendar Scope| GCAL["Google Calendar API (events.insert)"]
```

---

## Project Structure

```text
InfoPilot/
├── client/
│   ├── .env.example
│   └── src/
│       ├── components/
│       │   ├── AddToCalendarButton.jsx   # Direct Google Calendar sync
│       │   ├── CompleteProfileModal.jsx  # Post-OAuth academic details & password
│       │   ├── NoticeDetailModal.jsx     # Read-only notice/schedule preview
│       │   ├── PersonalDocsSection.jsx   # Student private upload & reminder manager
│       │   ├── ProtectedRoute.jsx        # Role-based route guard
│       │   ├── ReportsSection.jsx        # Charts, student roster & PDF export
│       │   └── UploadNoticeCard.jsx      # Faculty notice upload card
│       ├── pages/
│       │   ├── DocumentAnalysis.jsx      # Faculty split-screen review & editor
│       │   ├── Landing.jsx
│       │   ├── Login.jsx
│       │   ├── Register.jsx
│       │   ├── StudentDashboard.jsx
│       │   └── TeacherDashboard.jsx
│       └── utils/
│           └── noticeHelpers.js          # Date/type formatting & smart Maps filter
│
└── server/
    ├── .env.example
    ├── app.js                            # Express setup, routes & cron startup
    ├── config/db.js                      # MongoDB connection
    ├── controller/
    │   ├── authController.js
    │   ├── calendarController.js
    │   ├── noticeController.js
    │   └── personalDocController.js
    ├── middleware/
    │   ├── uploadMiddlware.js            # Multer config (10 MB private storage)
    │   └── userAuth.js                   # JWT verification & authorizeRoles guard
    ├── model/
    │   ├── facultyEmailSchema.js
    │   ├── noticeSchema.js
    │   ├── personalDocSchema.js
    │   └── userSchema.js
    ├── routes/
    │   ├── authRoutes.js
    │   ├── calendarRoutes.js
    │   ├── noticeRoutes.js
    │   └── personalDocRoutes.js
    └── utils/
        ├── documentPipeline.js           # Shared OCR + AI extraction pipeline
        ├── emailService.js               # Nodemailer Gmail transporter
        ├── infoParser.js                 # Gemini + OpenRouter structured parser
        ├── reminderScheduler.js          # Daily node-cron 24h reminder job
        └── textExtractor.js              # Sharp, Tesseract, pdf-parse, Mammoth
```

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, Vite 8, Tailwind CSS v4, React Router v7, Axios, `@react-oauth/google` |
| **Backend** | Node.js, Express 5, MongoDB, Mongoose 9, JWT (`jsonwebtoken` + `cookie-parser`), `bcrypt` |
| **OCR & Parsing** | `sharp`, `tesseract.js`, `pdf-parse`, `mammoth`, `@google/genai`, OpenRouter REST API |
| **Automation** | `nodemailer`, `node-cron`, Google Calendar v3 REST API |

---

## API Reference

| Module | Method & Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| **Auth** | `POST /auth/signup` | Public | Register with email & password |
| | `POST /auth/login` | Public | Login & set HTTP-only JWT cookie |
| | `POST /auth/google` | Public | Google OAuth login / auto-role detection |
| | `PATCH /auth/complete-profile` | Auth | Save `collegeId`, `department`, `password` |
| | `POST /auth/logout` | Public | Clear auth cookie |
| **Notices** | `POST /notices/upload` | Faculty / Admin | Upload & extract official notice |
| | `GET /notices` | Auth | List notices (published + dept-scoped for students) |
| | `GET /notices/report` | Faculty / Admin | Department summary, audit & student roster |
| | `GET /notices/:id` | Auth | Get single notice details |
| | `GET /notices/:id/file` | Auth | Stream original notice file privately |
| | `PATCH /notices/:id` | Faculty / Admin | Update fields, publish & trigger student email alert |
| | `DELETE /notices/:id` | Faculty / Admin | Delete notice |
| **Personal Docs** | `POST /personal-docs/upload` | Student | Upload & auto-extract personal document |
| | `GET /personal-docs` | Student | List logged-in student's personal docs |
| | `GET /personal-docs/:id/file` | Student (Owner) | Stream original personal file |
| | `PATCH /personal-docs/:id` | Student (Owner) | Update details or toggle `reminderEnabled` |
| | `DELETE /personal-docs/:id` | Student (Owner) | Delete personal doc & stored file |
| **Calendar** | `POST /calendar/sync` | Auth | Insert event or full `timetable[]` into Google Calendar |

---

## Local Setup & Installation

### 1. Prerequisites
- **Node.js** v18+ and **npm**
- **MongoDB Atlas** (or local MongoDB instance)
- **Google Cloud Console** project with:
  - OAuth 2.0 Web Client ID (authorized origin: `http://localhost:5173`)
  - **Google Calendar API** enabled + `https://www.googleapis.com/auth/calendar.events` scope + Test Users added
- **Gemini API Key** (and optional OpenRouter API Key)
- **Gmail App Password** (for `nodemailer` alerts & reminders)

### 2. Backend Setup (`server/`)
```bash
cd server
npm install
cp .env.example .env
```
Fill in your credentials inside `server/.env`, then start the backend:
```bash
node app.js
# or: npx nodemon app.js
```
The API server runs on `http://localhost:5000`.

### 3. Frontend Setup (`client/`)
```bash
cd client
npm install
cp .env.example .env
```
Update `client/.env` with `VITE_BASE_URL=http://localhost:5000` and your `VITE_OAUTH_CLIENT_ID`, then start Vite:
```bash
npm run dev
```
Open `http://localhost:5173` in your browser.

---

## Security Notes
- Sensitive files (`server/.env`, `client/.env`, `server/uploads/`, `server/eng.traineddata`, `node_modules/`) are excluded via `.gitignore`.
- Uploaded documents are never exposed via `express.static`; files are streamed only through JWT-protected and role/ownership-checked API endpoints.
