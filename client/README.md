# HRM Suite — Client Web Application

Frontend for the **HR & Payroll Management System**, built with React 19, Vite 8, React Router 7, Recharts, Lucide Icons, Framer Motion, and Socket.IO Client.

## Key UI Modules

- **Authentication & Security** (`src/pages/auth/LoginPage.jsx`)
  - Role-based Sign In (`Employee`, `HR Admin`, `Super Admin`)
  - **Remember Me** (30-day `localStorage` session vs 1-day `sessionStorage`)
  - Password visibility toggle (`Eye` / `EyeOff`) on all password inputs
  - Email OTP Registration & **Forgot Password / OTP Reset**
- **Modular Role Dashboards** (`src/pages/dashboard/`)
  - `super-admin/` — Organization KPIs, Payroll & Department Charts, Organization Work/Leave/Holiday Calendar, Live Employee Selfies & Announcements, Approvals, Audit Trail
  - `hr-admin/` — HR Operations KPIs, Camera Check-In, Recruitment & Approvals, Payroll Charts, Team Calendar
  - `employee/` — Self-Service Camera Check-In (`OK / Retake` → `Take Break` → `Check Out`, locked once checked out per day), Shift Timer, Latest Payslip, Work Updates & Personal Calendar
- **HR, Time, Payroll & Governance Pages**
  - Attendance & Selfies, Leaves, Work & Leave Calendar, Holiday Calendar, Employees, Departments, Designations, Shifts, Users & Access, Roles & RBAC, Salary Structures & Live Calculator, Payroll Runs, Payslips (printable & downloadable), Reimbursements, Candidates, Performance Reviews, Documents Vault, Announcements, Real-Time Mail Center, Daily Work Updates, Audit Logs, and Profile & Settings.
- **Standardized Table Actions & Mobile Responsiveness**
  - Unified `TableActions` bar (`View`, `Download`, `Edit`, `Delete` + aligned workflow actions) and `RecordDetailModal` across pages.
  - Responsive layout with fixed desktop sidebar, slide-over mobile drawer with backdrop, touch-scrollable tables, and phone-friendly calendar & modals.

## Scripts

```bash
npm run dev      # Start Vite dev server on http://localhost:5173 (proxies /api to http://127.0.0.1:5000)
npm run build    # Build production bundle to dist/
npm run preview  # Preview built production assets
npm run lint     # Run ESLint across src/
```

See the root [README.md](../README.md) for full-stack setup, backend APIs, MongoDB Atlas configuration, and RBAC details.
