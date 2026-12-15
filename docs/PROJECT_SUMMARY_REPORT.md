# CampusGate — Project Documentation & Prompt Change Report

- **Repository:** `https://github.com/rohitdurgale288-byte/CampusGate.git`
- **Branch:** `main`
- **Last Updated:** 2026-12-15 (IST)
- **Maintainer / Exclusive Admin Email:** `rohitdurgale288@gmail.com`

---

## 1. Prompt-by-Prompt Change Log (Changed, Added & Failed)

### Prompt 1 — Remove TypeScript, Keep HTML/CSS/JS + Supabase Backend
- **User Prompt:** *"okay Now make sure u dont have typescript break it down into html css java script make sure the backend stays still connected to supa base"*
- **Changed:**
  - Verified and retained the modern JavaScript/JSX frontend (`frontend/App.jsx`, `frontend/main.jsx`, `frontend/api/client.js`, `frontend/components/*.jsx`, `frontend/utils/*.js`, `frontend/lib/firebase.js`) and HTML/CSS entry points (`index.html`, `frontend/index.css`) rather than overwriting newer features (QR scanner & Firebase auth) with older TypeScript versions.
  - Confirmed `backend/db.js`, `backend/schema.js`, and `backend/app.js` remain connected to Supabase/PostgreSQL via `pg` + `drizzle-orm`.
- **Added:**
  - None (all `.jsx` / `.js` replacements were already present in `HEAD`, and stale `.ts` / `.tsx` duplicates were cleaned up).
- **Removed:**
  - Removed all 20 leftover TypeScript files: `frontend/App.tsx`, `frontend/main.tsx`, `frontend/api/client.ts`, `frontend/types/visitor.ts`, `frontend/utils/dateHelpers.ts`, `frontend/utils/googleAuth.ts`, `frontend/utils/passGenerator.ts`, all 11 `frontend/components/*.tsx` files, `src/db/schema.ts`, and `src/db/drizzle.config.ts`.
- **Failed / Blockers:**
  - `npm run build` (`vite build`) failed with `sh: vite: command not found` because `node_modules` is not installed locally in the workspace (dependencies in `package.json` need `npm install` or `bun install` first).
  - `npm run lint` (`node --check` across `server.js`, `backend/*.js`, `api/index.js`) **passed**.
- **Commit:** `52bd7f9`

---

### Prompt 2 — Commit & Push TypeScript Removal to GitHub
- **User Prompt:** *"commit it to my github and push it"*
- **Changed:**
  - Staged and committed the 20 deleted TypeScript files on branch `main`.
- **Added:**
  - Git commit `52bd7f9` pushed to `origin/main` (`681fe90..52bd7f9`).
- **Failed / Blockers:**
  - Initial sandboxed `git commit` failed with `fatal: Unable to create '.../.git/index.lock': Operation not permitted` and sandboxed `git push` failed with `Could not resolve host: github.com` due to sandbox restrictions; retried outside the sandbox and succeeded.
  - During pre-commit inspection, temporary edits to `.jsx` files from the first pass were caught via `git diff` and cleanly reverted with `git checkout HEAD` before committing, preserving `QrScannerView.jsx`, `firebase.js`, and `react-router-dom` routing.
- **Commit:** `52bd7f9`

---

### Prompt 3 — Add Magic UI `InteractiveHoverButton` for Google Sign-In
- **User Prompt:** Added `@/registry/magicui/interactive-hover-button` snippet for the Google button on the sign-in screen.
- **Added:**
  - Created `registry/magicui/interactive-hover-button.jsx` (pure JavaScript/JSX — no TypeScript) providing the Magic UI `InteractiveHoverButton` component with CampusGate `#13294B` navy hover fill, expanding dot animation, icon slot, and sliding arrow indicator.
- **Changed:**
  - Updated `frontend/components/AuthPortalView.jsx` to import `InteractiveHoverButton` from `@/registry/magicui/interactive-hover-button` (via the `@` alias in `vite.config.js`) and replaced both the primary Google sign-in button (**Continue with Google** / **Sign in with Google (Admin)**) and the **Register Admin with Google** button.
- **Failed / Blockers:**
  - None (`npm run lint` passed).
- **Commit:** `9b701c7`

---

### Prompt 4 — Confirm Repository Target & Push `InteractiveHoverButton`
- **User Prompts:** *"which repo did u add these chnges to"* → *"okay push them to github"*
- **Changed:**
  - Confirmed target remote `https://github.com/rohitdurgale288-byte/CampusGate.git` (`main`).
  - Staged, committed, and pushed `frontend/components/AuthPortalView.jsx` and `registry/magicui/interactive-hover-button.jsx`.
- **Added:**
  - Git commit `9b701c7` pushed to `origin/main` (`52bd7f9..9b701c7`).
- **Failed / Blockers:**
  - Sandboxed `git commit` and `git push` hit the same sandbox `.git/index.lock` and DNS restrictions; retried unsandboxed and succeeded cleanly.
- **Commit:** `9b701c7`

---

### Prompt 5 — Generate & Maintain Summary Report (Markdown + PDF) on GitHub
- **User Prompt:** *"now make sure u genrte a summary report of what has being chnagd what has being added what has beinf failed with each and every prompt i give and keep on updating it on github as a DOC pdf so i know what all has beign used and explain me things used in the project"*
- **Added:**
  - `docs/PROJECT_SUMMARY_REPORT.md` — Living Markdown documentation & prompt-by-prompt changelog.
  - `docs/CampusGate_Summary_Report.pdf` — Printable PDF edition generated via headless Google Chrome from structured HTML/CSS.
- **Changed:**
  - Established the documentation structure to update both the Markdown doc and PDF on GitHub with each prompt going forward.
- **Failed / Blockers:**
  - `pandoc` and `wkhtmltopdf` were not installed on the system; used installed `/Applications/Google Chrome.app` headless PDF rendering instead.
- **Commit:** `1920865`

---

### Prompt 6 — Apply Framer Workflows Black Theme & Motion Animations
- **User Prompt:** *"https://www.framer.com/workflows?utm_source=dribbble&utm_medium=paid&utm_campaign=automations26 add this theme. along wuth few animation s"* → *"copy this black theme..."*
- **Changed:**
  - Updated `frontend/index.css` to a pure black `#000000` Framer Workflows canvas (`framer-canvas` dot-grid + ambient `#0099FF` radial spotlight), frosted obsidian `.framer-surface` cards, dark `color-scheme: dark` form focus rings, animated `.workflow-beam-line` connectors, `.framer-float` subtle float keyframe, and dark skeleton shimmer (while keeping `@media print` white for printable passes).
  - Updated `registry/magicui/interactive-hover-button.jsx` to dark obsidian (`#111218` surface, `border-white/15`, `#0099FF` expanding hover fill & glow).
  - Updated all application views (`frontend/App.jsx`, `AuthPortalView.jsx`, `OverviewView.jsx`, `VisitorLogView.jsx`, `RegisterVisitorView.jsx`, `ApprovalsView.jsx`, `QrScannerView.jsx`, `FacilitiesPolicyView.jsx`, `VisitorSelfServicePortal.jsx`, `VisitorDrawer.jsx`, `PassModal.jsx`, `StatusIndicator.jsx`, `LoadingSkeleton.jsx`) to the black theme while preserving the crisp white printable badge sheet inside `PassModal.jsx`.
- **Added:**
  - Animated **Live Security Flow** workflow node pipeline (`Google Identity` → `Host & Watchlist` → `QR Gate Credential`) with animated beam connectors and hover slide in `AuthPortalView.jsx`.
  - Staggered `motion/react` metric card entrances, hover lifts (`whileHover={{ y: -2 }}`), glowing status dots, and floating QR scanner standby icon.
  - Updated `docs/PROJECT_SUMMARY_REPORT.md` and `docs/CampusGate_Summary_Report.pdf`.
- **Failed / Blockers:**
  - Initial `browser` subagent launched to inspect Framer URL was explicitly canceled by the user; proceeded directly with the Framer Workflows black canvas & workflow-node aesthetic and verified `npm run lint` passes.

---

## 2. Everything Used in CampusGate (Project Explanation)

### A. Tech Stack Overview
| Layer | Technology / Library | Purpose in CampusGate |
| --- | --- | --- |
| **Markup & Styling** | HTML5 (`index.html`), Tailwind CSS v4 (`@tailwindcss/vite`, `tailwindcss`, `autoprefixer`), Custom CSS (`frontend/index.css`) | Responsive institutional UI, Google Fonts (`Plus Jakarta Sans`, `IBM Plex Sans`, `IBM Plex Mono`), print badge styles (`@media print`), shimmer loading skeletons, and QR video viewport rules. |
| **Frontend UI** | React 19 (`react`, `react-dom`), React Router v7 (`react-router-dom`), Motion (`motion/react`), Lucide Icons (`lucide-react`) | Single-page application with client-side routes (`/`, `/visitors`, `/register`, `/approvals`, `/scanner`, `/facilities`), smooth tab/drawer animations, and icons. |
| **Custom UI Registry** | Magic UI (`registry/magicui/interactive-hover-button.jsx`) | Interactive animated Google sign-in button with expanding navy fill and arrow slide-in on hover. |
| **Build Tooling** | Vite 6 (`vite`, `@vitejs/plugin-react`) | Fast dev middleware (`server.js`), `@` path alias (`vite.config.js`), and production bundling to `dist/`. |
| **Authentication** | Firebase Auth (`firebase`, `firebase-admin`), Google OAuth 2.0 (`GOOGLE_CLIENT_ID` / `VITE_GOOGLE_CLIENT_ID`), `firebase-applet-config.json` | Google Sign-In popup/token verification. Visitors access the Self-Service Portal; Admin access is gated exclusively to `rohitdurgale288@gmail.com` (`ADMIN_OWNER_EMAIL` / `EXCLUSIVE_ADMIN_EMAIL`). |
| **QR & PDF Passes** | `qrcode`, `jspdf`, `html5-qrcode` | Generates QR verification codes (`passGenerator.js`), downloads 4×6-inch institutional PDF visitor badges, exports CSV logs, and scans live camera feeds or uploaded QR images at gates (`QrScannerView.jsx`). |
| **Backend Server** | Node.js (ESM), Express 4 (`express`), `dotenv` | REST API mounted at `/api` (`backend/app.js`), also wrapped for Vercel serverless functions (`api/index.js`) and local server (`server.js`). |
| **Database & ORM** | Supabase / PostgreSQL (`pg`), Drizzle ORM (`drizzle-orm`, `drizzle-kit`) | Connection-pooled PostgreSQL client with SSL (`backend/db.js`) and schema (`backend/schema.js`) storing users, admins, buildings, visitors, watchlist, audit log, and settings. |
| **Hosting / Deployment** | Vercel (`vercel.json`, `api/index.js`) | Builds frontend to `dist/`, routes `/api/(.*)` to `/api/index`, and rewrites SPA routes to `/index.html`. |

---

### B. Directory & File Breakdown
1. **Root Entry & Config**
   - `index.html`: Loads Google Fonts and mounts `/frontend/main.jsx` into `<div id="root">`.
   - `server.js`: Express entry point for local dev (`vite` middleware) and production (`dist/` static serving) on port `3000` (or `PORT`).
   - `api/index.js` & `vercel.json`: Serverless adapter and rewrite rules for Vercel deployment.
   - `vite.config.js`: Configures React + Tailwind plugins, copies `frontend/assets` on build, and aliases `@` → project root.
   - `.env.example`: Documents `SQL_*` (Supabase/Postgres), `CORS_ORIGIN`, `GOOGLE_CLIENT_ID`, `FIREBASE_*`, and `ADMIN_OWNER_EMAIL`.

2. **Backend (`backend/`)**
   - `backend/schema.js`: Defines 7 PostgreSQL tables via Drizzle ORM:
     1. `users`: Google-authenticated users (`uid`, `email`, `name`).
     2. `admins`: Authorized staff accounts (`id`, `uid`, `name`, `email`, `role`, `gate_assignment`, `google_enabled`, `last_login_at`).
     3. `buildings`: Campus buildings & access tiers (`Public Reception`, `Escort Required`, `Restricted Laboratory`).
     4. `visitors`: Full visit records, generated `pass_code` (`CV-XXXX-XXXX`), schedule, host, ID check, status (`pending_approval`, `expected`, `checked_in`, `checked_out`, `declined`), and timestamps.
     5. `watchlist`: Security screening alerts checked during visitor registration.
     6. `audit_log`: Chronological security & reception activity log (latest 200 events).
     7. `app_settings`: Key-value settings (such as `admin_invite_code`).
   - `backend/db.js`: Configures `pg.Pool` (max 3 connections on Vercel, 10 locally; automatic SSL for `supabase` hosts) and exports all Drizzle query helpers.
   - `backend/firebase-admin.js`: Verifies Bearer tokens via `firebase-admin/auth` (`verifyIdToken`) or direct Google OAuth `tokeninfo` / `userinfo` endpoints with an in-memory 60s token cache.
   - `backend/app.js`: Implements all `/api` endpoints:
     - `GET /api/health` & `GET /api/bootstrap`
     - `POST /api/auth/session` & `POST /api/auth/logout`
     - `GET /api/visitors/lookup/:passCode`
     - `POST /api/visitors`, `POST /api/visitors/:id/checkin`, `POST /api/visitors/:id/checkout`, `POST /api/visitors/:id/approve`, `POST /api/visitors/:id/decline`
     - `POST /api/buildings`, `POST /api/buildings/:id/toggle`
     - `POST /api/watchlist`, `DELETE /api/watchlist/:id`
     - `POST /api/admins/authorize`, `POST /api/admins/:id/toggle-google`, `POST /api/admins/rotate-invite`
     - `POST /api/session`, `POST /api/reset`

3. **Frontend (`frontend/` & `registry/`)**
   - `frontend/App.jsx`: Top-level router, auth state listener (`subscribeToAuth`), toast notifications, sidebar navigation, drawer, and pass modal.
   - `frontend/api/client.js`: Fetch wrapper attaching Firebase/Google Bearer tokens to `/api/*` requests.
   - `frontend/lib/firebase.js`: Initializes Firebase client SDK & Google Auth provider (with optional direct Google OAuth mode).
   - `frontend/components/AuthPortalView.jsx`: Visitor / Admin sign-in portal using `InteractiveHoverButton`.
   - `frontend/components/VisitorSelfServicePortal.jsx`: Self-service portal for visitors to submit requests, track approvals, and download PDF passes.
   - `frontend/components/OverviewView.jsx`: Reception desk metrics (On Campus, Expected Today, Pending Approvals, Active Facilities) and active roster.
   - `frontend/components/VisitorLogView.jsx`: Searchable, filterable directory with CSV export (`exportVisitorsCsv`).
   - `frontend/components/RegisterVisitorView.jsx`: Walk-in check-in, pre-registration, and host-approval form with live watchlist screening.
   - `frontend/components/ApprovalsView.jsx`: Queue to approve or decline visitor requests with clearance notes.
   - `frontend/components/QrScannerView.jsx`: Live camera QR scanner (`html5-qrcode`) and image-upload QR decoder for gate verification.
   - `frontend/components/FacilitiesPolicyView.jsx`: Manage buildings, watchlist entries, admin Google access, invite codes, operator desk profile, and database reset.
   - `frontend/components/VisitorDrawer.jsx`, `PassModal.jsx`, `StatusIndicator.jsx`, `LoadingSkeleton.jsx`: Slide-over visitor inspector, printable/downloadable 4×6 QR badge modal, status pills, and shimmer loaders.
   - `registry/magicui/interactive-hover-button.jsx`: Animated hover button used for Google sign-in.
