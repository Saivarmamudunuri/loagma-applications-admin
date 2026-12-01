import { PrismaClient } from "@prisma/client";
import { writeFile } from "node:fs/promises";
import path from "node:path";
import {
  buildSampleResumePdf,
  ensureResumeStorageDir,
  RESUME_STORAGE_DIR,
} from "../src/lib/pdf";

const prisma = new PrismaClient();

interface StageSeed {
  name: string;
  slug: string;
  position: number;
  color: string;
  isDefault?: boolean;
  isTerminal?: boolean;
  emailTemplateSubject?: string;
  emailTemplateBody?: string;
}

const JOB_SEEDS: Array<{
  slug: string;
  title: string;
  department: string;
  location: string;
  status: string;
  stages: StageSeed[];
}> = [
  {
    slug: "founding-engineer",
    title: "Founding Engineer",
    department: "Engineering",
    location: "Bengaluru / Hybrid",
    status: "OPEN",
    stages: [
      {
        name: "Applied",
        slug: "applied",
        position: 1,
        color: "slate",
        isDefault: true,
        emailTemplateSubject: "We received your application for Founding Engineer at Loagma",
        emailTemplateBody:
          "Thanks for applying to Loagma! Our founding team reviews every application personally and will get back to you within 4 business days.",
      },
      {
        name: "Resume Screen",
        slug: "resume-screen",
        position: 2,
        color: "blue",
        emailTemplateSubject: "Loagma Founding Engineer: Shortlisted for Resume Review",
        emailTemplateBody:
          "Hi! Your background caught our eye. Our engineering lead is reviewing your projects and we'll follow up shortly with next steps.",
      },
      {
        name: "Take-Home Project",
        slug: "take-home-project",
        position: 3,
        color: "amber",
        emailTemplateSubject: "Next step at Loagma: Founding Engineer Take-Home Build",
        emailTemplateBody:
          "We'd love to invite you to the next round! Here is our open-ended build prompt—we care most about your data modeling, priorities, and assumptions.",
      },
      {
        name: "Founder Interview",
        slug: "founder-interview",
        position: 4,
        color: "purple",
        emailTemplateSubject: "Invite: Architecture & Founder Chat with Loagma",
        emailTemplateBody:
          "Great work on your project! Please pick a 45-minute slot to walk through your technical decisions and meet the founders.",
      },
      {
        name: "Offer",
        slug: "offer",
        position: 5,
        color: "emerald",
        isTerminal: true,
        emailTemplateSubject: "Offer from Loagma — Founding Engineer",
        emailTemplateBody:
          "Congratulations! We would be thrilled to have you join Loagma as a Founding Engineer. Attached are the offer details.",
      },
      {
        name: "Rejected",
        slug: "rejected",
        position: 6,
        color: "rose",
        isTerminal: true,
        emailTemplateSubject: "Update on your Loagma Founding Engineer application",
        emailTemplateBody:
          "Thank you for taking the time to apply to Loagma. After careful review, we won't be moving forward for this role right now, though we'd love to stay in touch.",
      },
    ],
  },
  {
    slug: "account-executive",
    title: "Account Executive",
    department: "Sales",
    location: "Bengaluru / Remote",
    status: "OPEN",
    stages: [
      {
        name: "Applied",
        slug: "applied",
        position: 1,
        color: "slate",
        isDefault: true,
        emailTemplateSubject: "Application received: Account Executive at Loagma",
        emailTemplateBody:
          "Thanks for applying for the Account Executive role at Loagma. Our sales lead will review your profile soon.",
      },
      {
        name: "Intro Call",
        slug: "intro-call",
        position: 2,
        color: "blue",
        emailTemplateSubject: "Loagma Sales: 20-min Intro Call Invite",
        emailTemplateBody:
          "We'd love to learn more about your B2B sales experience and quota history. Here's a calendar link for a quick intro call.",
      },
      {
        name: "Mock Pitch",
        slug: "mock-pitch",
        position: 3,
        color: "amber",
        emailTemplateSubject: "Next step at Loagma: 30-min Discovery & Mock Pitch",
        emailTemplateBody:
          "Great chatting with you! For the next round, we'll run a 30-minute mock discovery and demo call.",
      },
      {
        name: "Final Panel",
        slug: "final-panel",
        position: 4,
        color: "purple",
        emailTemplateSubject: "Final Round: Meet the Loagma Leadership Team",
        emailTemplateBody:
          "You're invited to the final round with our founders to discuss GTM strategy and territory ownership.",
      },
      {
        name: "Offer",
        slug: "offer",
        position: 5,
        color: "emerald",
        isTerminal: true,
        emailTemplateSubject: "Offer from Loagma — Account Executive",
        emailTemplateBody:
          "We're excited to extend an offer to join Loagma's GTM team!",
      },
      {
        name: "Rejected",
        slug: "rejected",
        position: 6,
        color: "rose",
        isTerminal: true,
        emailTemplateSubject: "Update on your Loagma Account Executive application",
        emailTemplateBody:
          "Thank you for interviewing with Loagma. At this time we are moving ahead with other candidates.",
      },
    ],
  },
  {
    slug: "product-designer",
    title: "Product Designer",
    department: "Design",
    location: "Remote (India)",
    status: "OPEN",
    stages: [
      {
        name: "Applied",
        slug: "applied",
        position: 1,
        color: "slate",
        isDefault: true,
        emailTemplateSubject: "Application received: Product Designer at Loagma",
        emailTemplateBody:
          "Thanks for sharing your portfolio with Loagma! Our team will review your work shortly.",
      },
      {
        name: "Portfolio Review",
        slug: "portfolio-review",
        position: 2,
        color: "blue",
        emailTemplateSubject: "Loagma Design: Portfolio Deep-Dive",
        emailTemplateBody:
          "We loved your case studies and would like to schedule a 30-minute portfolio walkthrough.",
      },
      {
        name: "Design Critique",
        slug: "design-critique",
        position: 3,
        color: "amber",
        emailTemplateSubject: "Next step: Live Product & Design Critique with Loagma",
        emailTemplateBody:
          "In this session we'll review an existing Loagma workflow together and brainstorm improvements.",
      },
      {
        name: "Founder Chat",
        slug: "founder-chat",
        position: 4,
        color: "purple",
        emailTemplateSubject: "Final Chat with Loagma Founders",
        emailTemplateBody:
          "Excited for you to meet our founders to align on product vision and design culture.",
      },
      {
        name: "Offer",
        slug: "offer",
        position: 5,
        color: "emerald",
        isTerminal: true,
        emailTemplateSubject: "Offer from Loagma — Product Designer",
        emailTemplateBody:
          "Congratulations! Welcome to Loagma as our Product Designer.",
      },
      {
        name: "Rejected",
        slug: "rejected",
        position: 6,
        color: "rose",
        isTerminal: true,
        emailTemplateSubject: "Update on your Loagma Product Designer application",
        emailTemplateBody:
          "Thank you for sharing your portfolio with Loagma. We won't be moving forward for this role right now.",
      },
    ],
  },
];

const TAG_SEEDS = [
  { name: "strong-portfolio", color: "indigo" },
  { name: "referral", color: "emerald" },
  { name: "fast-track", color: "amber" },
  { name: "startup-experience", color: "cyan" },
  { name: "needs-follow-up", color: "rose" },
  { name: "remote-ok", color: "slate" },
];

interface ApplicationSeed {
  name: string;
  email: string;
  phone: string;
  jobSlug: string;
  stageSlug: string;
  historyPath: Array<{
    stageSlug: string;
    changedBy: string;
    comment?: string;
    hoursAgo: number;
  }>;
  coverLetter: string | null;
  resumeSummary: string[];
  tags: string[];
  notes: Array<{ authorName: string; body: string; hoursAgo: number }>;
  daysAgo: number;
}

const APPLICATION_SEEDS: ApplicationSeed[] = [
  {
    name: "Ananya Sharma",
    email: "ananya.sharma@example.com",
    phone: "+91 98450 11223",
    jobSlug: "founding-engineer",
    stageSlug: "founder-interview",
    daysAgo: 8,
    coverLetter:
      "I've spent the past 4 years building B2B SaaS workflows from 0 to 1 at a seed-stage fintech in Bengaluru. I love owning data models, backend reliability, and clean product UI end-to-end.",
    resumeSummary: [
      "Experience: Senior Full-Stack Engineer @ FinLedger (2022 - Present)",
      "Stack: TypeScript, Next.js, PostgreSQL, Prisma, Go, Redis",
      "Highlights: Designed ledger reconciliation engine processing 2M+ txns/month",
      "Education: B.Tech Computer Science, NIT Surathkal",
    ],
    tags: ["fast-track", "startup-experience", "strong-portfolio"],
    historyPath: [
      { stageSlug: "applied", changedBy: "Public Intake Form", hoursAgo: 192 },
      {
        stageSlug: "resume-screen",
        changedBy: "Priya Nair (Engineering)",
        comment: "Strong 0-to-1 fintech systems background.",
        hoursAgo: 160,
      },
      {
        stageSlug: "take-home-project",
        changedBy: "Priya Nair (Engineering)",
        comment: "Sent ATS take-home assignment.",
        hoursAgo: 120,
      },
      {
        stageSlug: "founder-interview",
        changedBy: "Aarav Mehta (Founder)",
        comment: "Clean schema design and thoughtful ASSUMPTIONS.md. Moving to founder round.",
        hoursAgo: 28,
      },
    ],
    notes: [
      {
        authorName: "Priya Nair (Engineering)",
        body: "Her take-home submission stood out—normalized applicants separately from applications and documented every edge case clearly.",
        hoursAgo: 30,
      },
      {
        authorName: "Aarav Mehta (Founder)",
        body: "Scheduled 45-min architecture & culture chat for Thursday 4 PM IST.",
        hoursAgo: 24,
      },
    ],
  },
  {
    name: "Karthik Subramanian",
    email: "karthik.sub@example.com",
    phone: "+91 98801 44556",
    jobSlug: "founding-engineer",
    stageSlug: "take-home-project",
    daysAgo: 5,
    coverLetter:
      "Referral from Vikram. Built developer tooling and internal admin systems in Python and TypeScript over the last 3 years.",
    resumeSummary: [
      "Experience: Software Engineer II @ CloudPulse (2023 - Present)",
      "Stack: Python, FastAPI, React, TypeScript, SQLite, Docker",
      "Highlights: Reduced customer onboarding admin turnaround by 60%",
      "Education: B.E. Information Science, RVCE Bengaluru",
    ],
    tags: ["referral", "startup-experience"],
    historyPath: [
      { stageSlug: "applied", changedBy: "Public Intake Form", hoursAgo: 120 },
      {
        stageSlug: "resume-screen",
        changedBy: "Aarav Mehta (Founder)",
        comment: "Referred by Vikram; good admin tooling track record.",
        hoursAgo: 96,
      },
      {
        stageSlug: "take-home-project",
        changedBy: "Priya Nair (Engineering)",
        comment: "Take-home sent; due Friday EOD.",
        hoursAgo: 48,
      },
    ],
    notes: [
      {
        authorName: "Aarav Mehta (Founder)",
        body: "Vikram worked with Karthik in 2022 and vouched strongly for his ownership mindset.",
        hoursAgo: 95,
      },
    ],
  },
  {
    name: "Neha Deshmukh",
    email: "neha.deshmukh@example.com",
    phone: "+91 97654 33221",
    jobSlug: "founding-engineer",
    stageSlug: "resume-screen",
    daysAgo: 3,
    coverLetter:
      "Full-stack engineer passionate about early-stage product velocity. Built two open-source workflow engines in TypeScript.",
    resumeSummary: [
      "Experience: Product Engineer @ StackCraft (2023 - Present)",
      "Stack: TypeScript, Node.js, React, GraphQL, Postgres",
      "Open Source: Maintainer of tiny-queue (1.4k GitHub stars)",
      "Education: B.Tech, IIIT Hyderabad",
    ],
    tags: ["strong-portfolio", "remote-ok"],
    historyPath: [
      { stageSlug: "applied", changedBy: "Public Intake Form", hoursAgo: 72 },
      {
        stageSlug: "resume-screen",
        changedBy: "Priya Nair (Engineering)",
        comment: "Impressive OSS work; reviewing GitHub repos today.",
        hoursAgo: 18,
      },
    ],
    notes: [
      {
        authorName: "Priya Nair (Engineering)",
        body: "Checked her OSS code quality—very clean TypeScript and solid docs.",
        hoursAgo: 16,
      },
    ],
  },
  {
    name: "Siddharth Rao",
    email: "siddharth.rao@example.com",
    phone: "+91 99002 77889",
    jobSlug: "founding-engineer",
    stageSlug: "applied",
    daysAgo: 1,
    coverLetter: null,
    resumeSummary: [
      "Experience: Backend Developer @ DataScale (2024 - Present)",
      "Stack: Java, Spring Boot, MySQL, AWS",
      "Highlights: Migrated legacy batch jobs to event-driven workers",
      "Education: B.Tech, VIT Vellore",
    ],
    tags: ["needs-follow-up"],
    historyPath: [
      { stageSlug: "applied", changedBy: "Public Intake Form", hoursAgo: 14 },
    ],
    notes: [],
  },
  {
    name: "Devika Menon",
    email: "devika.menon@example.com",
    phone: "+91 98111 66554",
    jobSlug: "founding-engineer",
    stageSlug: "rejected",
    daysAgo: 11,
    coverLetter:
      "Looking to transition from QA automation into founding engineering roles.",
    resumeSummary: [
      "Experience: SDET II @ EnterpriseCorp (2021 - Present)",
      "Stack: Selenium, Java, Jenkins, TestNG",
      "Highlights: Automated 800+ regression test cases",
      "Education: B.E. Electronics, Pune University",
    ],
    tags: [],
    historyPath: [
      { stageSlug: "applied", changedBy: "Public Intake Form", hoursAgo: 264 },
      {
        stageSlug: "resume-screen",
        changedBy: "Priya Nair (Engineering)",
        hoursAgo: 240,
      },
      {
        stageSlug: "rejected",
        changedBy: "Priya Nair (Engineering)",
        comment: "Strong QA background, but we need production full-stack product experience right now.",
        hoursAgo: 210,
      },
    ],
    notes: [
      {
        authorName: "Priya Nair (Engineering)",
        body: "Keep on radar if we open a dedicated QA / Reliability role next quarter.",
        hoursAgo: 209,
      },
    ],
  },
  {
    name: "Arjun Malhotra",
    email: "arjun.malhotra@example.com",
    phone: "+91 98204 55443",
    jobSlug: "founding-engineer",
    stageSlug: "offer",
    daysAgo: 14,
    coverLetter:
      "Previously co-founded a SaaS analytics tool (acquired 2024). Excited to build Loagma's core platform.",
    resumeSummary: [
      "Experience: Co-Founder & CTO @ MetricFlow (2021 - 2024)",
      "Stack: TypeScript, Next.js, Go, ClickHouse, Postgres",
      "Highlights: Scaled product from 0 to 140 paying B2B teams",
      "Education: B.Tech, IIT Delhi",
    ],
    tags: ["fast-track", "startup-experience"],
    historyPath: [
      { stageSlug: "applied", changedBy: "Public Intake Form", hoursAgo: 336 },
      { stageSlug: "resume-screen", changedBy: "Aarav Mehta (Founder)", hoursAgo: 320 },
      { stageSlug: "take-home-project", changedBy: "Priya Nair (Engineering)", hoursAgo: 260 },
      { stageSlug: "founder-interview", changedBy: "Aarav Mehta (Founder)", hoursAgo: 150 },
      {
        stageSlug: "offer",
        changedBy: "Aarav Mehta (Founder)",
        comment: "Unanimous yes from the team. Offer letter sent.",
        hoursAgo: 40,
      },
    ],
    notes: [
      {
        authorName: "Aarav Mehta (Founder)",
        body: "Verbal alignment on compensation & equity. Waiting on signed offer.",
        hoursAgo: 38,
      },
    ],
  },
  // Sales - Account Executive candidates
  {
    name: "Riya Chatterjee",
    email: "riya.chatterjee@example.com",
    phone: "+91 98301 99887",
    jobSlug: "account-executive",
    stageSlug: "final-panel",
    daysAgo: 9,
    coverLetter:
      "6 years in B2B SaaS outbound & mid-market closing. Exceeded 128% of annual quota in FY25 selling workflow software across India and SEA.",
    resumeSummary: [
      "Experience: Mid-Market AE @ OpsFlow (2022 - Present)",
      "Quota Attainment: 128% (FY25), 114% (FY24)",
      "Deal Size: $15k - $60k ACV, 45-day average sales cycle",
      "Education: MBA Marketing, NMIMS Mumbai",
    ],
    tags: ["fast-track", "startup-experience"],
    historyPath: [
      { stageSlug: "applied", changedBy: "Public Intake Form", hoursAgo: 216 },
      { stageSlug: "intro-call", changedBy: "Rohan Kapoor (Sales Lead)", hoursAgo: 180 },
      {
        stageSlug: "mock-pitch",
        changedBy: "Rohan Kapoor (Sales Lead)",
        comment: "Exceptional discovery questions—didn't jump straight to demo.",
        hoursAgo: 90,
      },
      {
        stageSlug: "final-panel",
        changedBy: "Rohan Kapoor (Sales Lead)",
        comment: "Advancing to final panel with founders.",
        hoursAgo: 20,
      },
    ],
    notes: [
      {
        authorName: "Rohan Kapoor (Sales Lead)",
        body: "Best mock discovery call we've had this month. Handled pricing pushback naturally.",
        hoursAgo: 20,
      },
    ],
  },
  {
    name: "Kabir Sethi",
    email: "kabir.sethi@example.com",
    phone: "+91 98180 22334",
    jobSlug: "account-executive",
    stageSlug: "mock-pitch",
    daysAgo: 4,
    coverLetter:
      "Built the initial outbound SDR-to-AE playbook at a Series A HRTech startup.",
    resumeSummary: [
      "Experience: Founding AE @ HireGrid (2023 - Present)",
      "Highlights: Closed first 35 logos from founder-led cold outbound",
      "Tools: HubSpot, Apollo, Gong, Notion",
      "Education: B.Com (Hons), Delhi University",
    ],
    tags: ["startup-experience", "remote-ok"],
    historyPath: [
      { stageSlug: "applied", changedBy: "Public Intake Form", hoursAgo: 96 },
      { stageSlug: "intro-call", changedBy: "Rohan Kapoor (Sales Lead)", hoursAgo: 70 },
      {
        stageSlug: "mock-pitch",
        changedBy: "Rohan Kapoor (Sales Lead)",
        comment: "High energy and scrappy outbound background. Mock pitch scheduled.",
        hoursAgo: 36,
      },
    ],
    notes: [],
  },
  {
    name: "Tanvi Kulkarni",
    email: "tanvi.kulkarni@example.com",
    phone: "+91 98220 77665",
    jobSlug: "account-executive",
    stageSlug: "applied",
    daysAgo: 1,
    coverLetter:
      "Enterprise account manager looking to move into a high-ownership AE seat at Loagma.",
    resumeSummary: [
      "Experience: Account Manager @ CloudCRM (2022 - Present)",
      "Highlights: Managed $1.2M ARR book with 96% net retention",
      "Education: BBA, Symbiosis Pune",
    ],
    tags: ["needs-follow-up"],
    historyPath: [
      { stageSlug: "applied", changedBy: "Public Intake Form", hoursAgo: 10 },
    ],
    notes: [],
  },
  // Design - Product Designer candidates
  {
    name: "Meera Krishnan",
    email: "meera.krishnan@example.com",
    phone: "+91 98401 33445",
    jobSlug: "product-designer",
    stageSlug: "design-critique",
    daysAgo: 6,
    coverLetter:
      "Systems-minded product designer specializing in dense B2B dashboards and internal workflow tools.",
    resumeSummary: [
      "Experience: Product Designer @ LedgerUI (2022 - Present)",
      "Portfolio: meera.design — 4 case studies on complex admin workflows",
      "Tools: Figma, Design Tokens, Tailwind CSS, Prototyping",
      "Education: B.Des, IDC IIT Bombay",
    ],
    tags: ["strong-portfolio", "remote-ok"],
    historyPath: [
      { stageSlug: "applied", changedBy: "Public Intake Form", hoursAgo: 144 },
      {
        stageSlug: "portfolio-review",
        changedBy: "Maya Lin (Operations)",
        comment: "Clean typography and strong information density judgment.",
        hoursAgo: 100,
      },
      {
        stageSlug: "design-critique",
        changedBy: "Aarav Mehta (Founder)",
        comment: "Invited to live critique of our applicant workflow.",
        hoursAgo: 32,
      },
    ],
    notes: [
      {
        authorName: "Maya Lin (Operations)",
        body: "Her dashboard redesign case study directly mirrors the kind of back-office UX we build at Loagma.",
        hoursAgo: 98,
      },
    ],
  },
  // Repeat applicant applying to a second role (Product Designer + Founding Engineer) to showcase Applicant normalization!
  {
    name: "Neha Deshmukh",
    email: "neha.deshmukh@example.com",
    phone: "+91 97654 33221",
    jobSlug: "product-designer",
    stageSlug: "portfolio-review",
    daysAgo: 2,
    coverLetter:
      "In addition to Founding Engineer, I've led design engineering & Figma systems for our developer tools and would love to be considered if there's a hybrid design-eng fit.",
    resumeSummary: [
      "Experience: Product & Design Engineer @ StackCraft (2023 - Present)",
      "Portfolio: neha.codes/design — Figma component systems + React",
      "Education: B.Tech, IIIT Hyderabad",
    ],
    tags: ["strong-portfolio", "remote-ok"],
    historyPath: [
      { stageSlug: "applied", changedBy: "Public Intake Form", hoursAgo: 48 },
      {
        stageSlug: "portfolio-review",
        changedBy: "Maya Lin (Operations)",
        comment: "Also active in Founding Engineer pipeline—great hybrid design-engineer profile.",
        hoursAgo: 12,
      },
    ],
    notes: [
      {
        authorName: "Maya Lin (Operations)",
        body: "Cross-referencing with Priya's notes on her Founding Engineer application.",
        hoursAgo: 11,
      },
    ],
  },
  {
    name: "Ishaan Verma",
    email: "ishaan.verma@example.com",
    phone: "+91 98712 88990",
    jobSlug: "product-designer",
    stageSlug: "applied",
    daysAgo: 1,
    coverLetter: null,
    resumeSummary: [
      "Experience: UI/UX Designer @ StudioPixel (2023 - Present)",
      "Tools: Figma, Framer, Webflow",
      "Highlights: Designed 12 marketing sites and mobile onboarding flows",
    ],
    tags: [],
    historyPath: [
      { stageSlug: "applied", changedBy: "Public Intake Form", hoursAgo: 6 },
    ],
    notes: [],
  },
];

async function main() {
  console.log("Seeding Loagma Job Applications Admin database...");
  await ensureResumeStorageDir();

  // Clear existing data idempotently in dependency order
  await prisma.emailLog.deleteMany();
  await prisma.applicationTag.deleteMany();
  await prisma.note.deleteMany();
  await prisma.stageHistory.deleteMany();
  await prisma.application.deleteMany();
  await prisma.applicant.deleteMany();
  await prisma.pipelineStage.deleteMany();
  await prisma.job.deleteMany();
  await prisma.tag.deleteMany();

  // 1. Create Tags
  const tagMap = new Map<string, string>();
  for (const t of TAG_SEEDS) {
    const created = await prisma.tag.create({ data: t });
    tagMap.set(created.name, created.id);
  }

  // 2. Create Jobs & Job-Specific Pipeline Stages
  const jobMap = new Map<
    string,
    { id: string; title: string; stageBySlug: Map<string, { id: string; name: string; subject: string | null; body: string | null }> }
  >();

  for (const jobSeed of JOB_SEEDS) {
    const job = await prisma.job.create({
      data: {
        slug: jobSeed.slug,
        title: jobSeed.title,
        department: jobSeed.department,
        location: jobSeed.location,
        status: jobSeed.status,
      },
    });

    const stageBySlug = new Map<
      string,
      { id: string; name: string; subject: string | null; body: string | null }
    >();

    for (const stageSeed of jobSeed.stages) {
      const stage = await prisma.pipelineStage.create({
        data: {
          jobId: job.id,
          name: stageSeed.name,
          slug: stageSeed.slug,
          position: stageSeed.position,
          color: stageSeed.color,
          isDefault: stageSeed.isDefault ?? false,
          isTerminal: stageSeed.isTerminal ?? false,
          emailTemplateSubject: stageSeed.emailTemplateSubject ?? null,
          emailTemplateBody: stageSeed.emailTemplateBody ?? null,
        },
      });
      stageBySlug.set(stage.slug, {
        id: stage.id,
        name: stage.name,
        subject: stage.emailTemplateSubject,
        body: stage.emailTemplateBody,
      });
    }

    jobMap.set(job.slug, { id: job.id, title: job.title, stageBySlug });
  }

  // 3. Create Applicants, Applications, Sample PDF Resumes, StageHistory, Notes, Tags, EmailLogs
  const now = Date.now();

  for (const appSeed of APPLICATION_SEEDS) {
    const jobInfo = jobMap.get(appSeed.jobSlug);
    if (!jobInfo) throw new Error(`Missing job ${appSeed.jobSlug}`);

    const currentStageInfo = jobInfo.stageBySlug.get(appSeed.stageSlug);
    if (!currentStageInfo) throw new Error(`Missing stage ${appSeed.stageSlug}`);

    const normalizedEmail = appSeed.email.toLowerCase();
    const applicant = await prisma.applicant.upsert({
      where: { email: normalizedEmail },
      update: { name: appSeed.name, phone: appSeed.phone },
      create: {
        name: appSeed.name,
        email: normalizedEmail,
        phone: appSeed.phone,
      },
    });

    // Generate a real, renderable PDF on disk
    const safeBase = appSeed.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const resumeOriginalName = `${safeBase}-resume.pdf`;
    const resumeStoredName = `seed-${appSeed.jobSlug}-${safeBase}.pdf`;
    const pdfBuffer = buildSampleResumePdf([
      `${appSeed.name} — Resume`,
      `Target Role: ${jobInfo.title} (Loagma)`,
      `Email: ${normalizedEmail} | Phone: ${appSeed.phone}`,
      "------------------------------------------------------------",
      ...appSeed.resumeSummary,
      "------------------------------------------------------------",
      "Generated sample PDF for Loagma Job Applications Admin Demo.",
    ]);
    await writeFile(path.join(RESUME_STORAGE_DIR, resumeStoredName), pdfBuffer);

    const appliedAt = new Date(now - appSeed.daysAgo * 24 * 60 * 60 * 1000);

    const application = await prisma.application.create({
      data: {
        applicantId: applicant.id,
        jobId: jobInfo.id,
        currentStageId: currentStageInfo.id,
        resumeOriginalName,
        resumeStoredName,
        resumeMimeType: "application/pdf",
        resumeSizeBytes: pdfBuffer.length,
        coverLetter: appSeed.coverLetter,
        appliedAt,
      },
    });

    // Create stage history & corresponding simulated email logs
    let prevStageId: string | null = null;
    for (const step of appSeed.historyPath) {
      const targetStage = jobInfo.stageBySlug.get(step.stageSlug);
      if (!targetStage) continue;

      const changedAt = new Date(now - step.hoursAgo * 60 * 60 * 1000);

      await prisma.stageHistory.create({
        data: {
          applicationId: application.id,
          fromStageId: prevStageId,
          toStageId: targetStage.id,
          changedBy: step.changedBy,
          comment: step.comment ?? null,
          changedAt,
        },
      });

      if (targetStage.subject && targetStage.body) {
        await prisma.emailLog.create({
          data: {
            applicationId: application.id,
            recipientEmail: normalizedEmail,
            subject: targetStage.subject,
            bodyPreview: targetStage.body,
            trigger: prevStageId === null ? "APPLICATION_RECEIVED" : "STAGE_CHANGE",
            triggeredBy: step.changedBy,
            loggedAt: changedAt,
          },
        });
      }

      prevStageId = targetStage.id;
    }

    // Create internal team notes
    for (const note of appSeed.notes) {
      await prisma.note.create({
        data: {
          applicationId: application.id,
          authorName: note.authorName,
          body: note.body,
          createdAt: new Date(now - note.hoursAgo * 60 * 60 * 1000),
        },
      });
    }

    // Attach tags
    for (const tagName of appSeed.tags) {
      const tagId = tagMap.get(tagName);
      if (tagId) {
        await prisma.applicationTag.create({
          data: {
            applicationId: application.id,
            tagId,
          },
        });
      }
    }
  }

  console.log(
    `Seeded ${JOB_SEEDS.length} jobs, ${APPLICATION_SEEDS.length} applications, and sample PDF resumes.`
  );
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
