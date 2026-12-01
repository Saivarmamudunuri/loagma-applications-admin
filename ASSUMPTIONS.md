# Assumptions & Design Decisions Log

This document is maintained **continuously during development** to record every product, data-model, UX, and technical assumption made for the Loagma Job Applications Admin System.

---

## 1. Project Kickoff & Scope Prioritization

- **Core Focus (3–4 high-value workflows done well):**
  1. **Searchable, multi-filter Applications Workspace** (search by name/email/phone/cover letter; filter by job, job-specific stage, and tag).
  2. **Job-specific Hiring Pipelines & Stage Transitions** with an immutable `stage_history` audit trail and simulated `email_logs` (no real emails sent).
  3. **Applicant Detail View** featuring inline PDF resume preview/download, cover letter, internal team notes, inline tag management, and a unified chronological activity timeline.
  4. **Public Intake Simulator (`/apply`)** mirroring the 6 fields on Loagma's public form (`name`, `email`, `phone`, `resume`, optional `cover_letter`, `job`) so reviewers can test real file uploads flowing straight into the admin pipeline.
- **Intentionally Excluded (per assignment instructions):**
  - Authentication / login / signup flows (replaced with a lightweight hardcoded reviewer switcher in the header so `stage_history`, `notes`, and `email_logs` record realistic actor names).
  - Real email delivery (replaced with `EmailLog` records + UI inspection in the activity timeline).
  - Production cloud deployment & automated test suites (local SQLite + filesystem setup prioritizes fast reviewer verification and code quality).

---

## 2. Data Model Assumptions (Initial)

- **Applicant vs. Application separation:**
  - The public form collects `name`, `email`, `phone`, `resume`, `cover_letter`, and `job`.
  - We normalized `Applicant` (keyed by lowercased `email`) separately from `Application` (linking `applicantId` + `jobId`).
  - *Why:* One candidate may apply to multiple roles at Loagma (e.g., Founding Engineer and Product Designer). Separating them avoids duplicating identity records and allows the admin UI to surface *"Also applied to..."* context.
  - *Constraint assumed:* One application per `(applicant, job)` pair (`@@unique([applicantId, jobId])`). Re-applying to the exact same role returns a friendly `409 Conflict` message rather than creating duplicate pipeline cards.
  - *Contact info updates:* If an existing applicant applies to a second job with updated `name` or `phone`, the `Applicant` record is updated to their latest contact info.
- **Job-specific hiring pipelines (`PipelineStage` scoped to `Job`):**
  - Engineering roles (e.g., *Founding Engineer*) use stages like `Applied -> Resume Screen -> Take-Home Project -> Founder Interview -> Offer / Rejected`, while Sales roles (e.g., *Account Executive*) use `Applied -> Intro Call -> Mock Pitch -> Final Panel -> Offer / Rejected`.
  - Storing `PipelineStage` per `Job` with an integer `position` and `isDefault` / `isTerminal` flags keeps stage ordering deterministic and prevents cross-job stage mismatches.

---

## 3. Backend, Validation & File Storage Assumptions

- **Resume storage & preview:**
  - Resumes are stored on local disk (`./storage/resumes/`) with UUID-prefixed sanitized filenames to prevent collisions and path traversal.
  - Accepted formats: `PDF`, `DOC`, `DOCX`, and `TXT` up to `5 MB`.
  - PDFs are served inline via `GET /api/applications/[id]/resume` (`Content-Disposition: inline`) so reviewers can preview resumes directly inside the admin panel without downloading, alongside a one-click download button (`?download=1`). Non-PDF files fall back cleanly to a download prompt.
- **Stage transition rules:**
  - Reviewers can move an application to **any** stage belonging to that application's `jobId` (including skipping stages for fast-track candidates, moving backward if needed, or moving directly to `Rejected`). Cross-job stage IDs are rejected at the API boundary (`400 Bad Request`).
  - Every transition runs inside a database transaction (`prisma.$transaction`) that updates `Application.currentStageId`, appends an immutable `StageHistory` record, and (when enabled and a stage template exists) records a simulated `EmailLog` entry.
- **Tag normalization:**
  - Tags are normalized to lowercase kebab-case (`"Strong Portfolio"` -> `"strong-portfolio"`) and upserted globally so hiring teams don't accidentally fragment filters with duplicate casing.
- **Search behavior:**
  - Search queries (`?search=...`) match across applicant `name`, `email`, `phone`, and `coverLetter` (ASCII case-insensitive via SQLite `LIKE`).

---

## 4. UI, Workflow & Edge-Case Assumptions

- **Master-Detail Split View vs. Separate Pages:**
  - Chose a master-detail workspace on `/` so hiring reviewers can rapidly scan candidates, click through applications without losing search/filter state, and jump directly between roles if a candidate applied to multiple positions (`Also applied to...`).
- **Hardcoded Reviewer Identity (`Acting as:` switcher):**
  - Since login/signup flows were explicitly excluded, a header dropdown lets a reviewer switch between 4 seeded Loagma team members (persisted in `localStorage`). Every stage move, internal note, and simulated email log records the currently active reviewer so audit trails stay realistic.
- **Per-Job Stage Funnel Filtering:**
  - Because Engineering (`Applied -> Resume Screen -> Take-Home Project -> Founder Interview -> Offer / Rejected`) and Sales (`Applied -> Intro Call -> Mock Pitch -> Final Panel -> Offer / Rejected`) have distinct stages, the stage-funnel filter bar appears dynamically when a specific job is selected.
- **Simulated Email Opt-Out on Stage Moves:**
  - By default, moving a candidate to a stage with an email template logs a `STAGE_CHANGE` record in `EmailLog` (clearly marked *"SIMULATED — NOT SENT"*). Reviewers can uncheck this box for silent internal stage moves (e.g., correcting a misclassified stage).
- **What I Would Do Differently With More Time:**
  - Add configurable pipeline stage CRUD per job (with safe migration rules when stages containing active candidates are renamed/reordered).
  - Move resume storage from local disk to S3/R2 with signed URLs and background virus scanning / text extraction for full-text resume search.
  - Add optimistic UI updates, bulk actions (bulk tag/reject), and integration tests for transactional stage transitions.


