# Loagma — Job Applications Admin System

An internal back-office hiring workspace built behind Loagma's public application form (`name`, `email`, `phone`, `resume`, optional `cover_letter`, and `job` applied to).

Instead of building many shallow features, this project focuses on **4 cohesive workflows done cleanly**:
1. **Searchable, Multi-Filter Applications Workspace:** Instant search across candidate contact info & cover letters, job tabs, dynamic per-job stage funnel filters, tag filtering, and sorting.
2. **Job-Specific Hiring Pipelines & Transactional Audit History:** Distinct stage pipelines per department (Engineering, Sales, Design) with an immutable `StageHistory` trail and simulated `EmailLog` entries (no real emails sent).
3. **Candidate Detail Workspace:** Inline PDF resume preview & download, cover letter view, cross-role applicant detection (*"Also applied to..."*), inline tag management, internal team notes, and a unified chronological activity timeline.
4. **Public Application Form Simulator (`/apply`):** Mirrors Loagma's 6 public form fields with real file upload so reviewers can submit a candidate and immediately manage them in the admin pipeline.

---

## Tech Stack

- **Framework:** Next.js 15 (App Router) + React 19 + TypeScript (`strict: true`)
- **Database & ORM:** SQLite (`prisma/dev.db`) + Prisma ORM (`prisma/schema.prisma`)
- **Validation:** Zod (`src/lib/validation.ts`)
- **Styling:** Tailwind CSS v4 + `lucide-react`
- **File Storage:** Local disk (`./storage/resumes/`) streamed safely via `/api/applications/[id]/resume`

---

## Local Setup (3 Commands)

```bash
npm install
npm run db:setup
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000).

> `npm run db:setup` applies Prisma migrations (`prisma/migrations/`) and runs `prisma/seed.ts`, populating **3 jobs**, **12 realistic applications** (including a multi-role applicant), valid sample PDF resumes on disk, stage histories, tags, internal notes, and simulated email logs.

To reset and re-seed the database at any time:

```bash
npm run db:seed
```

---

## Data Model Overview

See [`prisma/schema.prisma`](prisma/schema.prisma) and [`ASSUMPTIONS.md`](ASSUMPTIONS.md) for full details:

- **`Applicant`** (keyed by lowercased `email`) separated from **`Application`** (`@@unique([applicantId, jobId])`) so repeat applicants across different roles are linked rather than duplicated.
- **`Job`** owns ordered **`PipelineStage`** records (`position`, `isDefault`, `isTerminal`, plus simulated email templates).
- **`StageHistory`** records every stage transition (`fromStageId`, `toStageId`, `changedBy`, `comment`, `changedAt`) inside a `prisma.$transaction`.
- **`Note`**, **`Tag` / `ApplicationTag`**, and **`EmailLog`** connect cleanly to `Application`.

---

## Project Structure

```text
prisma/
  schema.prisma        # Normalized relational schema
  migrations/          # SQLite migration history
  seed.ts              # Idempotent seed script + sample PDF generator
src/
  app/
    page.tsx           # Main Admin Workspace
    apply/page.tsx     # Public Intake Form Simulator
    api/
      jobs/            # GET jobs + stage counts
      tags/            # GET tags + counts
      applications/    # GET filtered list, POST public intake
      applications/[id]/
        route.ts       # GET full application detail
        stage/         # POST transactional stage transition
        notes/         # POST internal team note
        tags/          # POST/DELETE tags
        resume/        # GET inline/download resume stream
  components/          # TopNav, AdminWorkspace, ApplicationDetailPanel
  lib/                 # Prisma singleton, PDF helpers, Zod schemas, formatters
storage/resumes/       # Uploaded & seeded resume files
ASSUMPTIONS.md         # Continuously maintained log of assumptions & tradeoffs
```
