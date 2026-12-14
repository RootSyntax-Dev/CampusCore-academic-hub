# CampusCore — Academic Hub & Role-Based College Portal

CampusCore Academic Hub is a responsive, offline-ready college and academic management portal built with HTML5, modular CSS3, and Vanilla ES6+ JavaScript. It separates institutional operations into dedicated **Admin**, **Teacher**, and **Student** portals with role-based access control, persistent `localStorage` state, date-wise attendance registers, tuition fee receipts, department analytics, campus notices, and audit logs.

> **Live Preview:** [https://rootsyntax-dev.github.io/CampusCore-academic-hub/](https://rootsyntax-dev.github.io/CampusCore-academic-hub/)

---

## Key Features

- **Role-Isolated Multi-Portal Architecture**
  - Separates operations into dedicated **Admin Portal**, **Teacher Portal**, and **Student Portal** views behind a unified landing page and login/sign-up modal.
  - Scopes permissions per role and college code (`campuscore_colleges_v3`, `campuscore_users_v3`, `campuscore_session_v3`) so staff controls and sensitive records remain isolated from student views.
- **Student Directory, Admissions & Lifecycle Management**
  - Supports full student CRUD via a slide-over drawer with field-level validation, unique admission/roll number checks, photo uploads, and custom department/branch presets (`CS`, `EE`, `ME`, `CE`, `EC`, plus custom branches).
  - Includes live global search (by name, roll number, or phone), multi-criteria filtering (branch, course, status, batch, sort), pagination, table/card layout toggles, and batch lifecycle actions.
- **Date-Wise Attendance Registers & Correction Workflow**
  - Tracks daily `Present`, `Late`, `Absent`, and `Excused` records per student with an attendance history modal.
  - Provides a structured attendance correction request modal with reason tracking and threshold-based at-risk student detection (configurable minimum attendance percentage).
- **Tuition Fee Ledger, Receipts & Printable Profiles**
  - Tracks `Paid`, `Partial`, and `Pending` fee statuses, collected amounts, and balance dues across departments and semesters.
  - Generates theme-consistent, printable tuition fee receipts and student profile summaries directly in the browser.
- **Institutional Analytics, Notices, Audit Logs & Data Portability**
  - Computes real-time metrics across departments, courses, batches, CGPA tiers (`Distinction`, `First Class`, etc.), Top Students, and Needs Attention queues.
  - Features a campus Notices & Circulars board, institutional Rules & Settings management, an Audit Log viewer, `.xlsx`/`.csv`/`.json` import & JSON backup/restore, and a persistent Light/Dark theme switcher (`campuscore_theme_v1`).

---

## Tech Stack

- **Markup**: Semantic HTML5
- **Styling**: Modular CSS3 (`variables.css`, `layout.css`, `components.css`, `responsive.css`) with Light/Dark theming and responsive grid/drawer layouts
- **Logic & State**: Vanilla ES6+ JavaScript (`data.js`, `store.js`, `analytics.js`, `render.js`, `app.js`) with browser `localStorage` persistence (zero backend or build step required)
- **Typography & Assets**: Google Fonts (`Inter`, `Plus Jakarta Sans`, `JetBrains Mono`) and custom SVG branding (`assets/favicon.svg`)

---

## Project Structure

```text
CampusCore-academic-hub/
├── assets/
│   └── favicon.svg
├── css/
│   ├── components.css
│   ├── layout.css
│   ├── responsive.css
│   └── variables.css
├── js/
│   ├── analytics.js
│   ├── app.js
│   ├── data.js
│   ├── render.js
│   └── store.js
├── .gitignore
├── index.html
└── README.md
```

---

## Local Setup

1. Clone the repository:

```bash
git clone https://github.com/RootSyntax-Dev/CampusCore-academic-hub.git
cd CampusCore-academic-hub
```

2. Run locally (no dependencies or build step required):

   - **Option A (Direct):** Open `index.html` directly in your browser.
   - **Option B (Local Static Server — Recommended):**

   ```bash
   python -m http.server 5500
   ```

   Then open `http://127.0.0.1:5500` in your browser (or use the **Live Server** extension in VS Code).

---

## Role Portals & Core Views

| Portal / View | Target Role | Description |
| :--- | :--- | :--- |
| **Landing & Auth** | All Users | Public portal selector with college-scoped Login / Sign Up and Light/Dark toggle. |
| **Dashboard Overview** | Admin, Teacher | Department & course breakdown, attendance & fee summary, top students, at-risk alerts, and recent notices. |
| **Admin Panel** | Admin | Full institutional controls, user management, batch lifecycle actions, and `.xlsx`/`.csv`/`.json` import & backup. |
| **Teacher Panel** | Teacher | Department-scoped roster, daily attendance marking, CGPA updates, and class/exam circulars. |
| **Student Portal** | Student | Personal attendance calendar, CGPA summary, fee payment status, printable receipts, and notices. |
| **Student Directory** | Admin, Teacher | Searchable, filterable, paginated student directory in table or card view with add/edit drawer. |
| **Attendance & Fees** | Admin, Teacher | Date-wise attendance register with correction logs, plus semester fee ledger and printable receipts. |
| **Departments, Audit & Rules** | Admin | Branch configuration, system activity audit log, academic threshold rules, and portal settings. |

---

<p align="center">Developed with ❤️ by <strong>RootSyntax-Dev</strong></p>
