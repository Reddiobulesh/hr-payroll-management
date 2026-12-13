# NexusHR — HR & Payroll Management System

Full-stack **Human Resource & Payroll Management System** built on **MERN + Socket.IO + MongoDB Atlas (`hr_payroll_db`)** with **3-tier Role-Based Access Control (RBAC)**, real-time live synchronization, camera-verified selfie attendance, automated payroll & itemized payslips, unified Work/Leave/Holiday calendars, email OTP verification & recovery, and an immutable compliance audit trail.

---

## Table of Contents

- [Tech Stack](#tech-stack)
- [Core Features](#core-features)
- [Role-Based Access Control (RBAC)](#role-based-access-control-rbac)
- [Project Structure](#project-structure)
- [Database Collections (20 Models)](#database-collections-20-models)
- [REST API Endpoints](#rest-api-endpoints)
- [Frontend Routes](#frontend-routes)
- [Environment Configuration](#environment-configuration)
- [Installation, Seeding & Running Locally](#installation-seeding--running-locally)
- [Default Demo Credentials](#default-demo-credentials)
- [Git Repository Setup](#git-repository-setup)
- [Troubleshooting](#troubleshooting)

---

## Tech Stack

### Frontend (`client/`)
- **React** `19.3.1` & **React DOM** `19.3.1`
- **Vite** `8.4.0` (with `/api` and `/socket.io` dev proxy to `127.0.0.1:5000`)
- **React Router DOM** `7.18.7`
- **Axios** `1.22.0` (JWT Bearer + actor headers interceptor)
- **Socket.IO Client** `4.8.4` (live database updates & user presence)
- **Recharts** `3.11.3` (role-specific analytics & payroll charts)
- **Framer Motion** `14.14.0` & **Lucide React** `1.87.0`

### Backend (`server/`)
- **Node.js** + **Express** `5.3.0`
- **MongoDB Atlas** + **Mongoose** `9.13.2`
- **Socket.IO** `4.8.4` (real-time notifications & cross-tab sync)
- **JSON Web Tokens (`jsonwebtoken`)** `9.0.3` & **`bcryptjs`** `3.0.3`
- **Nodemailer** `10.6.3` (Gmail/SMTP delivery + Mail Center logging)

---

## Core Features

### 1. Authentication, OTP & Security
- **Looping Video Login Experience**: Custom seamless MP4 gradient/constellation background (`client/public/login-bg.mp4` + fallback `login-bg-poster.jpg`) scoped exclusively to `/login`.
- **Role-Validated JWT Login**: Enforces `expectedRole` (`Super Admin`, `HR Admin`, or `Employee`) on sign-in.
- **Remember Me**: Uses persistent `localStorage` with a `30d` JWT when checked, or `sessionStorage` with a `1d` JWT for session-only logins.
- **Password Visibility Toggle**: Eye show/hide toggle across Sign In, Registration, and Reset Password fields.
- **Email OTP Registration & Password Recovery**: 6-digit OTP verification for both new account registration (`/api/auth/send-otp`, `/api/auth/verify-otp`) and password resets (`/api/auth/forgot-password`, `/api/auth/reset-password`).

### 2. Camera Check-In, Break & Check-Out
- Webcam selfie verification with **OK / Retake** confirmation before starting a shift (`SelfieCheckInWidget`).
- Supports **Take Break / Resume Work** and **Check Out**, calculating worked hours and locking repeat check-ins for the day.
- Excluded from **Super Admin** views to keep executive oversight clean and focused.

### 3. Unified Work, Leave & Holiday Calendar
- Color-coded monthly calendar across Dashboards, Attendance, Leaves, Calendar (`/calendar`), and Holiday Calendar (`/holidays`):
  - **Green**: Worked (completed shift)
  - **Blue**: Working Now (active shift)
  - **Red**: Leave / Absent
  - **Amber**: Public / Company Holiday
- Includes dedicated Holiday management for `Super Admin` & `HR Admin`, with read access for `Employee`.

### 4. Automated Payroll & Itemized Payslips
- Configurable **Salary Structures** (`Basic %`, `HRA %`, `Conveyance`, `Medical`, `Special Allowance %`, `PF Deduction %`, `Professional Tax`, `TDS %`).
- Monthly **Payroll Runs** (`/api/payrolls/generate`, `/api/payrolls/:id/mark-paid`) with net-pay calculations (`server/utils/salaryCalculator.js`).
- Single/bulk **Payslip** generation, email dispatch (`/api/payslips/:id/send-mail`), print view, and `.txt` record download.

### 5. Workforce Operations, Approvals & Compliance
- **Employees, Departments, Designations & Shifts**: Complete organization directory with searchable tables and dependent dropdowns.
- **Recruitment & Performance Reviews**: Candidate pipeline management and H1/H2 appraisal cycles with employee acknowledgment.
- **Reimbursements & Documents Vault**: Expense claims (`Pending` -> `Approved`/`Rejected` -> `Paid`) and employee contract/policy document tracking.
- **Daily Work Updates**: Employee daily logs reviewed by HR/Super Admin.
- **Mail Center & Real-Time Announcements**: Nodemailer + `EmailLog` persistence and live Socket.IO toast notifications.
- **Audit Logs & Live RBAC Matrix**: Immutable audit trail across mutations and a read-only RBAC permission viewer for Super Admin.
- **Mobile-Responsive UI**: Fixed desktop left sidebar, mobile slide-over drawer (`<= 960px`), responsive grids/modals/calendars (`<= 640px`), and standardized `TableActions` + `RecordDetailModal` across every table.

---

## Role-Based Access Control (RBAC)

Defined in [`server/config/rbac.js`](server/config/rbac.js) and mirrored in [`client/src/App.jsx`](client/src/App.jsx):

| Role | Access Scope |
| :--- | :--- |
| **Super Admin** | Full system governance across all 20 collections: Portal Users (`read`, `create`, `update`, `delete`), RBAC Matrix (`read`), Audit Logs (`read`, `delete`), Email Logs, Approvals (`leaves`, `reimbursements`, `workUpdates`), Payroll (`generate`, `markPaid`), Holidays, and all HR/Org modules. |
| **HR Admin** | Full HR & Payroll operations: Employees, Departments, Designations, Attendance, Leaves (+ approvals), Holidays, Shifts, Salary Structures, Payrolls (+ `generate`, `markPaid`), Payslips, Candidates, Performance Reviews, Reimbursements (+ approvals), Documents, Announcements, Work Updates (+ reviews), and Email Logs. |
| **Employee** | Strictly `:self`-scoped self-service: Dashboard (`read`), Profile (`read`, `update`), Attendance (`read:self`, `create:self`, `update:self`), Leaves (`read:self`, `create:self`), Holidays (`read`), Payslips (`read:self`), Performance Reviews (`read:self`, `update:self`), Reimbursements (`read:self`, `create:self`), Documents (`read:self`), Notifications (`read`, `update`), Work Updates (`read:self`, `create:self`, `update:self`), and Email Logs (`read:self`). |

---

## Project Structure

```text
hr-payroll-management/
├── .gitignore                          # Excludes node_modules, .env secrets, and build artifacts
├── README.md                           # Full project documentation
├── client/                             # React 19 + Vite frontend
│   ├── README.md                       # Client UI module overview
│   ├── index.html
│   ├── vite.config.js                  # Port 5173 + /api & /socket.io proxy with 503 resilience
│   ├── public/
│   │   ├── hrm-logo.png                # Brand logo
│   │   ├── login-bg.mp4                # Seamless looping login background video
│   │   └── login-bg-poster.jpg         # Login background video poster frame
│   └── src/
│       ├── api/                        # axiosClient.js & hrApi.js
│       ├── components/                 # Layout, Sidebar, Header, Footer, Modal, DataTable, TableActions,
│       │                               # RecordDetailModal, AttendanceLeaveCalendar, SelfieCheckInWidget
│       ├── context/                    # AuthContext.jsx & RealtimeContext.jsx
│       ├── pages/
│       │   ├── auth/                   # LoginPage (Sign In, OTP Register, Forgot/Reset Password)
│       │   ├── dashboard/              # super-admin/, hr-admin/, employee/, shared/
│       │   ├── attendance/
│       │   ├── calendar/
│       │   ├── holidays/
│       │   ├── leaves/
│       │   ├── shifts/
│       │   ├── employees/
│       │   ├── departments/
│       │   ├── designations/
│       │   ├── salary-structures/
│       │   ├── payrolls/
│       │   ├── payslips/
│       │   ├── candidates/
│       │   ├── performance-reviews/
│       │   ├── reimbursements/
│       │   ├── documents/
│       │   ├── work-updates/
│       │   ├── notifications/
│       │   ├── mail-center/
│       │   ├── users/
│       │   ├── rbac/
│       │   ├── audit-logs/
│       │   └── settings/
│       ├── utils/                      # formatters.js, rbac.js, payloadHelpers.js, recordDownload.js
│       ├── App.jsx
│       ├── index.css
│       └── main.jsx
└── server/                             # Express 5 + Mongoose 9 + Socket.IO backend
    ├── .env.example                    # Safe environment variable template
    ├── index.js                        # Immediate HTTP/Socket.IO listener + DB readiness guard
    ├── seed.js                         # Idempotent Atlas seeder + default holidays & admin provisioning
    ├── config/
    │   ├── db.js                       # MongoDB Atlas connector (with SRV DNS fallback)
    │   └── rbac.js                     # Centralized PERMISSIONS_MATRIX
    ├── controllers/
    │   └── crudFactory.js              # Role- and :self-scoped CRUD controller factory
    ├── middleware/
    │   └── auth.js                     # JWT verification & route permission middleware
    ├── models/                         # 20 Mongoose models + index.js
    ├── routes/                         # REST route modules + index.js
    └── utils/                          # audit.js, mailer.js, realtime.js, salaryCalculator.js
```

---

## Database Collections (20 Models)

Defined in [`server/models/index.js`](server/models/index.js):

`users`, `employees`, `departments`, `designations`, `attendance`, `leaves`, `shifts`, `salaryStructures`, `payrolls`, `payslips`, `candidates`, `performanceReviews`, `reimbursements`, `documents`, `notifications`, `auditLogs`, `workUpdates`, `otpCodes`, `emailLogs`, `holidays`

---

## REST API Endpoints

All endpoints are mounted under `/api` (see [`server/routes/index.js`](server/routes/index.js)):

| Route Group | Endpoints / Methods |
| :--- | :--- |
| **Health** | `GET /api/health` (DB connection status & collection document counts) |
| **Auth & Profile** | `GET /api/auth/demo-users`, `POST /api/auth/send-otp`, `POST /api/auth/verify-otp`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `PUT /api/auth/profile`, `POST /api/auth/forgot-password`, `POST /api/auth/reset-password` |
| **RBAC & Dashboard** | `GET /api/rbac/matrix`, `GET /api/dashboard` |
| **Attendance** | `POST /api/attendance/clock-in`, `POST /api/attendance/break-start`, `POST /api/attendance/break-end`, `POST /api/attendance/clock-out`, plus standard CRUD |
| **Leaves** | `PATCH /api/leaves/:id/approve`, `PATCH /api/leaves/:id/reject`, plus standard CRUD |
| **Payrolls & Payslips** | `POST /api/payrolls/generate`, `POST /api/payrolls/:id/mark-paid`, `POST /api/payslips/generate-single`, `POST /api/payslips/:id/send-mail`, plus standard CRUD |
| **Reimbursements** | `PATCH /api/reimbursements/:id/approve`, `PATCH /api/reimbursements/:id/reject`, `PATCH /api/reimbursements/:id/pay`, plus standard CRUD |
| **Work Updates & Notices** | `PATCH /api/workUpdates/:id/review`, `PATCH /api/notifications/mark-all-read`, plus standard CRUD |
| **Scoped CRUD Resources** | `/api/users`, `/api/employees`, `/api/departments`, `/api/designations`, `/api/shifts`, `/api/salaryStructures`, `/api/candidates`, `/api/performanceReviews`, `/api/documents`, `/api/auditLogs`, `/api/holidays`, `/api/emailLogs` |

---

## Frontend Routes

Defined in [`client/src/App.jsx`](client/src/App.jsx):

- `/login` — Public Sign In, Email OTP Registration & Password Recovery (with looping background video)
- `/` — Role-specific Dashboard (`SuperAdminDashboard`, `HrAdminDashboard`, or `EmployeeDashboard`)
- `/attendance`, `/calendar`, `/holidays`, `/leaves`, `/shifts`
- `/employees`, `/departments`, `/designations`
- `/salary-structures`, `/payrolls`, `/payslips`
- `/candidates`, `/performance-reviews`, `/reimbursements`, `/documents`, `/work-updates`
- `/notifications`, `/mail-center`, `/settings`
- `/users`, `/rbac`, `/audit-logs`

---

## Environment Configuration

Copy [`server/.env.example`](server/.env.example) to `server/.env` and fill in your credentials (never commit `server/.env`):

```env
PORT=5000
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/hr_payroll_db?retryWrites=true&w=majority
JWT_SECRET=replace-with-a-long-random-secret

# Default Admin Credentials (provisioned automatically on startup if missing)
SUPER_ADMIN_NAME=Aarav Sharma
SUPER_ADMIN_EMAIL=aarav.sharma@nexushr.io
SUPER_ADMIN_PASSWORD=Admin@123
SUPER_ADMIN_PHONE=+91 98450 11201

HR_ADMIN_NAME=Meera Nair
HR_ADMIN_EMAIL=meera.nair@nexushr.io
HR_ADMIN_PASSWORD=Admin@123
HR_ADMIN_PHONE=+91 98450 11202

# Optional SMTP Configuration (for OTP, Leave Decisions & Payslip Emails)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-16-char-app-password
SMTP_FROM="NexusHR Payroll <your-email@gmail.com>"
```

> **Note**: When SMTP credentials are not configured, registration/reset OTPs are still stored in `EmailLog` and previewed directly in the UI for local testing.

---

## Installation, Seeding & Running Locally

### 1. Install Dependencies
```bash
npm --prefix server install
npm --prefix client install
```

### 2. Seed Sample Data (Optional)
Populates all 20 collections with sample departments, designations, shifts, 12 employees, attendance, leaves, holidays, payroll runs, payslips, reviews, documents, and logs:
```bash
npm --prefix server run seed
```

### 3. Start Development Servers
Run backend and frontend in separate terminals from the project root:

```bash
# Terminal 1 — Express + Socket.IO Backend (http://localhost:5000)
npm --prefix server run dev

# Terminal 2 — Vite + React Frontend (http://localhost:5173)
npm --prefix client run dev
```

Open **`http://localhost:5173`** in your browser.

### 4. Production Build
```bash
npm --prefix client run build
```

---

## Default Demo Credentials

Select the matching **Portal Role** button on `/login` before signing in:

| Role | Email | Password |
| :--- | :--- | :--- |
| **Super Admin** | `aarav.sharma@nexushr.io` | `Admin@123` |
| **HR Admin** | `meera.nair@nexushr.io` | `Admin@123` |
| **Employee** | `kabir.menon@nexushr.io` | `Admin@123` |

---

## Git Repository Setup

A root `.gitignore` is included to ensure `server/.env`, `node_modules/`, and `client/dist/` are never committed.

```bash
# 1. Initialize Git in the project root
git init
git branch -M main

# 2. Verify server/.env and node_modules are ignored
git status

# 3. Stage and create initial commit
git add .
git commit -m "Initial commit: NexusHR HR & Payroll Management System"

# 4. Create an empty repository on GitHub/GitLab, then push
git remote add origin https://github.com/<your-username>/hr-payroll-management.git
git push -u origin main
```

---

## Troubleshooting

- **`ECONNREFUSED 127.0.0.1:5000` in Vite terminal**: Make sure the backend server is running (`npm --prefix server run dev`). `server/index.js` binds port `5000` immediately and waits for MongoDB Atlas initialization via a `/api` readiness guard, while `client/vite.config.js` returns a clean `503` JSON response if the backend is offline.
- **MongoDB Atlas `querySrv ECONNREFUSED` on Windows**: `server/config/db.js` automatically switches Node's DNS resolver to `['8.8.8.8', '1.1.1.1']` for `mongodb+srv://` URIs.
- **Role Mismatch Error on Login**: Ensure the **Select Portal Role** card (`Super Admin`, `HR Admin`, or `Employee`) matches the account's role in the database.
