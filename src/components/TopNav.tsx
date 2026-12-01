"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Briefcase, FilePlus2, UserCheck } from "lucide-react";
import { TEAM_REVIEWERS } from "@/lib/constants";

interface TopNavProps {
  activeReviewer?: string;
  onReviewerChange?: (reviewer: string) => void;
}

export function TopNav({ activeReviewer, onReviewerChange }: TopNavProps) {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-sm font-bold text-white">
              L
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold tracking-tight text-slate-900">
                  Loagma
                </span>
                <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">
                  Hiring Admin
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                Internal Applications Workspace
              </p>
            </div>
          </Link>

          <nav className="flex items-center gap-1">
            <Link
              href="/"
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                pathname === "/"
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              <Briefcase className="h-4 w-4" />
              Applications
            </Link>
            <Link
              href="/apply"
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                pathname === "/apply"
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              <FilePlus2 className="h-4 w-4" />
              Public Form Simulator
            </Link>
          </nav>
        </div>

        {activeReviewer && onReviewerChange && (
          <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5">
            <UserCheck className="h-4 w-4 text-slate-500" />
            <label
              htmlFor="reviewer-select"
              className="text-xs font-medium text-slate-500"
            >
              Acting as:
            </label>
            <select
              id="reviewer-select"
              value={activeReviewer}
              onChange={(e) => onReviewerChange(e.target.value)}
              className="bg-transparent text-xs font-semibold text-slate-800 focus:outline-none"
            >
              {TEAM_REVIEWERS.map((reviewer) => (
                <option key={reviewer} value={reviewer}>
                  {reviewer}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>
    </header>
  );
}
