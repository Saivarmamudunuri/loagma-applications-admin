"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  FileText,
  FilterX,
  MessageSquare,
  Plus,
  Search,
  SlidersHorizontal,
  Tag as TagIcon,
} from "lucide-react";
import {
  TEAM_REVIEWERS,
  getStageColorStyle,
  getTagColorStyle,
} from "@/lib/constants";
import { formatRelativeTime } from "@/lib/format";
import type { ApplicationListItemDTO, JobDTO, TagDTO } from "@/types/ats";
import { TopNav } from "./TopNav";
import { ApplicationDetailPanel } from "./ApplicationDetailPanel";

interface AdminWorkspaceProps {
  initialAppId?: string | null;
}

export function AdminWorkspace({ initialAppId = null }: AdminWorkspaceProps) {
  const [activeReviewer, setActiveReviewer] = useState<string>(
    TEAM_REVIEWERS[0]
  );

  // Filters & sorting
  const [selectedJobId, setSelectedJobId] = useState<string>("");
  const [selectedStageId, setSelectedStageId] = useState<string>("");
  const [selectedTagName, setSelectedTagName] = useState<string>("");
  const [searchInput, setSearchInput] = useState<string>("");
  const [debouncedSearch, setDebouncedSearch] = useState<string>("");
  const [sortBy, setSortBy] = useState<"newest" | "updated" | "name">("newest");

  // Data
  const [jobs, setJobs] = useState<JobDTO[]>([]);
  const [tags, setTags] = useState<TagDTO[]>([]);
  const [applications, setApplications] = useState<ApplicationListItemDTO[]>(
    []
  );
  const [loadingApps, setLoadingApps] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Selected application
  const [selectedAppId, setSelectedAppId] = useState<string | null>(
    initialAppId
  );

  // Persist active reviewer in localStorage
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("loagma_active_reviewer");
      if (saved && (TEAM_REVIEWERS as readonly string[]).includes(saved)) {
        setActiveReviewer(saved);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  function handleReviewerChange(reviewer: string) {
    setActiveReviewer(reviewer);
    try {
      window.localStorage.setItem("loagma_active_reviewer", reviewer);
    } catch {
      // Ignore storage errors
    }
  }

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 200);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const fetchMetadata = useCallback(async () => {
    try {
      const [jobsRes, tagsRes] = await Promise.all([
        fetch("/api/jobs", { cache: "no-store" }),
        fetch("/api/tags", { cache: "no-store" }),
      ]);
      if (jobsRes.ok) {
        const jobsData = await jobsRes.json();
        setJobs(jobsData.jobs ?? []);
      }
      if (tagsRes.ok) {
        const tagsData = await tagsRes.json();
        setTags(tagsData.tags ?? []);
      }
    } catch {
      // Metadata errors handled gracefully
    }
  }, []);

  const fetchApplications = useCallback(async () => {
    setLoadingApps(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (debouncedSearch) params.set("search", debouncedSearch);
      if (selectedJobId) params.set("jobId", selectedJobId);
      if (selectedStageId) params.set("stageId", selectedStageId);
      if (selectedTagName) params.set("tag", selectedTagName);
      params.set("sort", sortBy);

      const res = await fetch(`/api/applications?${params.toString()}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to load applications");
      }
      const list: ApplicationListItemDTO[] = data.applications ?? [];
      setApplications(list);

      // Auto-select first application if none selected yet
      setSelectedAppId((prev) => {
        if (prev && list.some((a) => a.id === prev)) return prev;
        if (initialAppId && list.some((a) => a.id === initialAppId))
          return initialAppId;
        return list.length > 0 ? list[0].id : null;
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load applications"
      );
    } finally {
      setLoadingApps(false);
    }
  }, [
    debouncedSearch,
    selectedJobId,
    selectedStageId,
    selectedTagName,
    sortBy,
    initialAppId,
  ]);

  useEffect(() => {
    fetchMetadata();
  }, [fetchMetadata]);

  useEffect(() => {
    fetchApplications();
  }, [fetchApplications]);

  const handleMutated = useCallback(() => {
    fetchMetadata();
    fetchApplications();
  }, [fetchMetadata, fetchApplications]);

  const selectedJob = useMemo(
    () => jobs.find((j) => j.id === selectedJobId) ?? null,
    [jobs, selectedJobId]
  );

  const totalApplicationsCount = useMemo(
    () => jobs.reduce((acc, j) => acc + j._count.applications, 0),
    [jobs]
  );

  const hasActiveFilters = Boolean(
    debouncedSearch || selectedJobId || selectedStageId || selectedTagName
  );

  function clearAllFilters() {
    setSearchInput("");
    setDebouncedSearch("");
    setSelectedJobId("");
    setSelectedStageId("");
    setSelectedTagName("");
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <TopNav
        activeReviewer={activeReviewer}
        onReviewerChange={handleReviewerChange}
      />

      <main className="mx-auto max-w-[1440px] px-4 py-5 sm:px-6">
        {/* Page Header & Job Tabs */}
        <div className="flex flex-col gap-4 border-b border-slate-200 pb-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-xl font-semibold tracking-tight text-slate-900">
                Candidate Applications
              </h1>
              <p className="text-xs text-slate-500">
                Review incoming applicants, move candidates across job-specific
                pipelines, and track team notes.
              </p>
            </div>

            <Link
              href="/apply"
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-slate-800"
            >
              <Plus className="h-3.5 w-3.5" />
              Simulate Public Application
            </Link>
          </div>

          {/* Job Selector Tabs */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setSelectedJobId("");
                setSelectedStageId("");
              }}
              className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                selectedJobId === ""
                  ? "border-slate-900 bg-slate-900 text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
              }`}
            >
              <span>All Roles</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                  selectedJobId === ""
                    ? "bg-white/20 text-white"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                {totalApplicationsCount}
              </span>
            </button>

            {jobs.map((job) => {
              const isSelected = selectedJobId === job.id;
              return (
                <button
                  key={job.id}
                  type="button"
                  onClick={() => {
                    setSelectedJobId(job.id);
                    setSelectedStageId("");
                  }}
                  className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                    isSelected
                      ? "border-slate-900 bg-slate-900 text-white"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  <span>{job.title}</span>
                  <span
                    className={`text-[10px] ${
                      isSelected ? "text-slate-300" : "text-slate-400"
                    }`}
                  >
                    {job.department}
                  </span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                      isSelected
                        ? "bg-white/20 text-white"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {job._count.applications}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Job-Specific Stage Funnel Filter (shown when a specific job is selected) */}
          {selectedJob && (
            <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-white p-2.5">
              <span className="mr-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                {selectedJob.title} Stages:
              </span>
              <button
                type="button"
                onClick={() => setSelectedStageId("")}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                  selectedStageId === ""
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                All ({selectedJob._count.applications})
              </button>
              {selectedJob.stages.map((stage) => {
                const isStageActive = selectedStageId === stage.id;
                const style = getStageColorStyle(stage.color);
                const count = stage._count?.currentApplications ?? 0;

                return (
                  <button
                    key={stage.id}
                    type="button"
                    onClick={() =>
                      setSelectedStageId(isStageActive ? "" : stage.id)
                    }
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                      isStageActive
                        ? "border-slate-900 bg-slate-900 text-white"
                        : "border-slate-200 bg-slate-50/80 text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        isStageActive ? "bg-white" : style.dot
                      }`}
                    />
                    <span>{stage.name}</span>
                    <span
                      className={`rounded-full px-1.5 text-[10px] ${
                        isStageActive
                          ? "bg-white/20 text-white"
                          : "bg-white text-slate-500"
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Search, Tag Filter, and Sort Controls */}
          <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-1 flex-wrap items-center gap-2.5">
              <div className="relative min-w-[260px] flex-1 max-w-md">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search name, email, phone, or cover letter..."
                  className="w-full rounded-lg border border-slate-300 bg-white py-1.5 pr-3 pl-9 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                />
              </div>

              {/* Tag Filter */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                  <TagIcon className="h-3.5 w-3.5" />
                  Tag:
                </span>
                <select
                  value={selectedTagName}
                  onChange={(e) => setSelectedTagName(e.target.value)}
                  aria-label="Filter by tag"
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-slate-900 focus:outline-none"
                >
                  <option value="">All tags</option>
                  {tags.map((t) => (
                    <option key={t.id} value={t.name}>
                      {t.name} ({t._count?.applications ?? 0})
                    </option>
                  ))}
                </select>
              </div>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100"
                >
                  <FilterX className="h-3.5 w-3.5" />
                  Clear filters
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-3.5 w-3.5 text-slate-400" />
              <label htmlFor="sort-select" className="text-xs text-slate-500">
                Sort:
              </label>
              <select
                id="sort-select"
                value={sortBy}
                onChange={(e) =>
                  setSortBy(e.target.value as "newest" | "updated" | "name")
                }
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-slate-900 focus:outline-none"
              >
                <option value="newest">Newest Applied</option>
                <option value="updated">Recently Updated</option>
                <option value="name">Name (A–Z)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Master-Detail Content Area */}
        <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
          {/* Applications List */}
          <div
            className={`${
              selectedAppId ? "lg:col-span-5" : "lg:col-span-12"
            } space-y-2.5`}
          >
            <div className="flex items-center justify-between px-1 text-xs text-slate-500">
              <span>
                Showing{" "}
                <strong className="text-slate-800">
                  {applications.length}
                </strong>{" "}
                {applications.length === 1 ? "application" : "applications"}
              </span>
            </div>

            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-700">
                {error}
              </div>
            )}

            {loadingApps ? (
              <div className="space-y-2.5">
                {[1, 2, 3, 4].map((n) => (
                  <div
                    key={n}
                    className="h-24 animate-pulse rounded-xl border border-slate-200 bg-white"
                  />
                ))}
              </div>
            ) : applications.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
                <p className="text-sm font-medium text-slate-700">
                  No applications match your filters
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Try clearing your search or filters, or submit a test
                  application.
                </p>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    className="mt-4 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
                  >
                    Reset Filters
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-2">
                {applications.map((app) => {
                  const isSelected = selectedAppId === app.id;
                  const stageStyle = getStageColorStyle(app.currentStage.color);

                  return (
                    <button
                      key={app.id}
                      type="button"
                      onClick={() => setSelectedAppId(app.id)}
                      className={`w-full rounded-xl border p-3.5 text-left transition ${
                        isSelected
                          ? "border-slate-900 bg-white ring-2 ring-slate-900/10 shadow-xs"
                          : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/70"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="truncate text-sm font-semibold text-slate-900">
                              {app.applicant.name}
                            </span>
                          </div>
                          <p className="truncate text-xs text-slate-500">
                            {app.applicant.email}
                          </p>
                        </div>

                        <span
                          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium ${stageStyle.badge}`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${stageStyle.dot}`}
                          />
                          {app.currentStage.name}
                        </span>
                      </div>

                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                        <span className="font-medium text-slate-700">
                          {app.job.title}
                        </span>

                        <div className="flex items-center gap-3">
                          {app.coverLetter && (
                            <span
                              className="inline-flex items-center gap-1 text-slate-400"
                              title="Has cover letter"
                            >
                              <FileText className="h-3 w-3" />
                            </span>
                          )}
                          {app._count.notes > 0 && (
                            <span className="inline-flex items-center gap-1 text-slate-500">
                              <MessageSquare className="h-3 w-3" />
                              {app._count.notes}
                            </span>
                          )}
                          <span>{formatRelativeTime(app.appliedAt)}</span>
                        </div>
                      </div>

                      {app.tags.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1">
                          {app.tags.map(({ tag }) => (
                            <span
                              key={tag.id}
                              className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${getTagColorStyle(
                                tag.color
                              )}`}
                            >
                              {tag.name}
                            </span>
                          ))}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Detail Panel */}
          {selectedAppId && (
            <div className="lg:sticky lg:top-20 lg:col-span-7">
              <ApplicationDetailPanel
                applicationId={selectedAppId}
                activeReviewer={activeReviewer}
                allTags={tags}
                onClose={() => setSelectedAppId(null)}
                onSelectApplication={(id) => setSelectedAppId(id)}
                onMutated={handleMutated}
              />
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
