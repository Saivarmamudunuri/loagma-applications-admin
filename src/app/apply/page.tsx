"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  FileUp,
  Sparkles,
} from "lucide-react";
import { TopNav } from "@/components/TopNav";
import type { JobDTO } from "@/types/ats";

export default function PublicApplySimulatorPage() {
  const [jobs, setJobs] = useState<JobDTO[]>([]);
  const [loadingJobs, setLoadingJobs] = useState(true);

  const [jobId, setJobId] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [coverLetter, setCoverLetter] = useState("");
  const [resumeFile, setResumeFile] = useState<File | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdAppId, setCreatedAppId] = useState<string | null>(null);

  useEffect(() => {
    async function loadJobs() {
      try {
        const res = await fetch("/api/jobs", { cache: "no-store" });
        const data = await res.json();
        const openJobs: JobDTO[] = (data.jobs ?? []).filter(
          (j: JobDTO) => j.status === "OPEN"
        );
        setJobs(openJobs);
        if (openJobs.length > 0) {
          setJobId(openJobs[0].id);
        }
      } catch {
        setError("Failed to load open jobs.");
      } finally {
        setLoadingJobs(false);
      }
    }
    loadJobs();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setCreatedAppId(null);

    if (!resumeFile) {
      setError("Please attach a resume file (PDF, DOC, DOCX, or TXT).");
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("jobId", jobId);
      formData.append("name", name);
      formData.append("email", email);
      formData.append("phone", phone);
      if (coverLetter.trim()) {
        formData.append("coverLetter", coverLetter);
      }
      formData.append("resume", resumeFile);

      const res = await fetch("/api/applications", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();

      if (!res.ok) {
        if (data.details) {
          const firstError = Object.values(
            data.details as Record<string, string[]>
          )
            .flat()
            .find(Boolean);
          throw new Error(firstError || data.error || "Submission failed");
        }
        throw new Error(data.error || "Submission failed");
      }

      setCreatedAppId(data.applicationId);
      setName("");
      setEmail("");
      setPhone("");
      setCoverLetter("");
      setResumeFile(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <TopNav />

      <main className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
        <div className="mb-6">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600">
            <Sparkles className="h-3.5 w-3.5 text-amber-500" />
            Public Intake Simulator
          </div>
          <h1 className="mt-2.5 text-2xl font-semibold tracking-tight text-slate-900">
            Apply to Loagma
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Simulates Loagma&apos;s public application form (6 fields: job,
            name, email, phone, resume file, and optional cover letter).
            Submissions enter the admin pipeline immediately.
          </p>
        </div>

        {createdAppId && (
          <div className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
              <div className="flex-1">
                <h2 className="text-sm font-semibold text-emerald-900">
                  Application submitted &amp; entered initial stage!
                </h2>
                <p className="mt-1 text-xs text-emerald-800">
                  Created application record, saved resume file to disk,
                  recorded initial stage history, and logged simulated
                  confirmation email.
                </p>
                <div className="mt-3">
                  <Link
                    href={`/?appId=${encodeURIComponent(createdAppId)}`}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
                  >
                    View in Admin Workspace
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        )}

        {error && (
          <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
            {error}
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-xs"
        >
          <div>
            <label
              htmlFor="jobId"
              className="block text-xs font-semibold text-slate-700"
            >
              Role Applying For <span className="text-rose-500">*</span>
            </label>
            <select
              id="jobId"
              required
              disabled={loadingJobs}
              value={jobId}
              onChange={(e) => setJobId(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
            >
              {jobs.map((job) => (
                <option key={job.id} value={job.id}>
                  {job.title} — {job.department} ({job.location})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="name"
                className="block text-xs font-semibold text-slate-700"
              >
                Full Name <span className="text-rose-500">*</span>
              </label>
              <input
                id="name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Aarohi Deshpande"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="phone"
                className="block text-xs font-semibold text-slate-700"
              >
                Phone Number <span className="text-rose-500">*</span>
              </label>
              <input
                id="phone"
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g. +91 98765 43210"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="email"
              className="block text-xs font-semibold text-slate-700"
            >
              Email Address <span className="text-rose-500">*</span>
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="e.g. aarohi@example.com"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="resume"
              className="block text-xs font-semibold text-slate-700"
            >
              Resume (PDF, DOC, DOCX, or TXT — max 5 MB){" "}
              <span className="text-rose-500">*</span>
            </label>
            <label
              htmlFor="resume"
              className="mt-1.5 flex cursor-pointer items-center justify-between rounded-lg border border-dashed border-slate-300 bg-slate-50/70 px-4 py-3 transition hover:border-slate-400 hover:bg-slate-100/70"
            >
              <div className="flex items-center gap-2.5 text-xs text-slate-600">
                <FileUp className="h-4 w-4 text-slate-500" />
                {resumeFile ? (
                  <span className="font-medium text-slate-900">
                    {resumeFile.name} ({Math.round(resumeFile.size / 1024)} KB)
                  </span>
                ) : (
                  <span>Click to select a resume file...</span>
                )}
              </div>
              <span className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700">
                Browse
              </span>
              <input
                id="resume"
                type="file"
                accept=".pdf,.doc,.docx,.txt,application/pdf"
                className="sr-only"
                onChange={(e) => setResumeFile(e.target.files?.[0] ?? null)}
              />
            </label>
          </div>

          <div>
            <label
              htmlFor="coverLetter"
              className="block text-xs font-semibold text-slate-700"
            >
              Cover Letter <span className="font-normal text-slate-400">(optional)</span>
            </label>
            <textarea
              id="coverLetter"
              rows={4}
              value={coverLetter}
              onChange={(e) => setCoverLetter(e.target.value)}
              placeholder="Tell Loagma why you're excited about this role..."
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between border-t border-slate-200 pt-4">
            <Link
              href="/"
              className="text-xs font-medium text-slate-500 hover:text-slate-800"
            >
              ← Back to Admin Workspace
            </Link>

            <button
              type="submit"
              disabled={submitting || loadingJobs}
              className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {submitting ? "Submitting..." : "Submit Application"}
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}
