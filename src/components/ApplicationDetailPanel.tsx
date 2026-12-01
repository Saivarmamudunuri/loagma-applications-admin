"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Calendar,
  Check,
  Copy,
  Download,
  ExternalLink,
  FileText,
  History,
  Mail,
  MessageSquarePlus,
  Phone,
  Plus,
  Send,
  Tag as TagIcon,
  X,
} from "lucide-react";
import { getStageColorStyle, getTagColorStyle } from "@/lib/constants";
import {
  formatBytes,
  formatDateTime,
  formatRelativeTime,
  formatShortDate,
} from "@/lib/format";
import type {
  ApplicationDetailDTO,
  PipelineStageDTO,
  TagDTO,
} from "@/types/ats";

interface ApplicationDetailPanelProps {
  applicationId: string;
  activeReviewer: string;
  allTags: TagDTO[];
  onClose?: () => void;
  onSelectApplication: (id: string) => void;
  onMutated: () => void;
}

type DetailTab = "overview" | "notes-tags" | "activity";

export function ApplicationDetailPanel({
  applicationId,
  activeReviewer,
  allTags,
  onClose,
  onSelectApplication,
  onMutated,
}: ApplicationDetailPanelProps) {
  const [detail, setDetail] = useState<ApplicationDetailDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<DetailTab>("overview");
  const [copiedEmail, setCopiedEmail] = useState(false);

  // Stage transition state
  const [pendingStage, setPendingStage] = useState<PipelineStageDTO | null>(
    null
  );
  const [transitionComment, setTransitionComment] = useState("");
  const [logSimulatedEmail, setLogSimulatedEmail] = useState(true);
  const [transitioning, setTransitioning] = useState(false);

  // Notes state
  const [noteBody, setNoteBody] = useState("");
  const [savingNote, setSavingNote] = useState(false);

  // Tag state
  const [newTagName, setNewTagName] = useState("");
  const [savingTag, setSavingTag] = useState(false);

  const [actionError, setActionError] = useState<string | null>(null);

  const fetchDetail = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/applications/${applicationId}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to load application");
      }
      setDetail(data.application);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load application"
      );
    } finally {
      setLoading(false);
    }
  }, [applicationId]);

  useEffect(() => {
    setPendingStage(null);
    setTransitionComment("");
    setActionError(null);
    fetchDetail();
  }, [fetchDetail]);

  const timelineItems = useMemo(() => {
    if (!detail) return [];
    const historyItems = detail.stageHistory.map((item) => ({
      kind: "stage" as const,
      timestamp: item.changedAt,
      id: `stage-${item.id}`,
      data: item,
    }));
    const emailItems = detail.emailLogs.map((item) => ({
      kind: "email" as const,
      timestamp: item.loggedAt,
      id: `email-${item.id}`,
      data: item,
    }));
    return [...historyItems, ...emailItems].sort(
      (a, b) =>
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
  }, [detail]);

  async function handleConfirmTransition() {
    if (!detail || !pendingStage) return;
    setTransitioning(true);
    setActionError(null);
    try {
      const res = await fetch(`/api/applications/${detail.id}/stage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          toStageId: pendingStage.id,
          changedBy: activeReviewer,
          comment: transitionComment,
          logSimulatedEmail,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to update stage");
      }
      setPendingStage(null);
      setTransitionComment("");
      await fetchDetail();
      onMutated();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Failed to update stage"
      );
    } finally {
      setTransitioning(false);
    }
  }

  async function handleAddNote(e: React.FormEvent) {
    e.preventDefault();
    if (!detail || !noteBody.trim()) return;
    setSavingNote(true);
    setActionError(null);
    try {
      const res = await fetch(`/api/applications/${detail.id}/notes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          authorName: activeReviewer,
          body: noteBody,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to save note");
      }
      setNoteBody("");
      await fetchDetail();
      onMutated();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Failed to save note"
      );
    } finally {
      setSavingNote(false);
    }
  }

  async function handleAddTag(tagName: string, color = "indigo") {
    if (!detail || !tagName.trim()) return;
    setSavingTag(true);
    setActionError(null);
    try {
      const res = await fetch(`/api/applications/${detail.id}/tags`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: tagName, color }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to add tag");
      }
      setNewTagName("");
      await fetchDetail();
      onMutated();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Failed to add tag"
      );
    } finally {
      setSavingTag(false);
    }
  }

  async function handleRemoveTag(tagId: string) {
    if (!detail) return;
    setActionError(null);
    try {
      const res = await fetch(
        `/api/applications/${detail.id}/tags?tagId=${encodeURIComponent(tagId)}`,
        { method: "DELETE" }
      );
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to remove tag");
      }
      await fetchDetail();
      onMutated();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Failed to remove tag"
      );
    }
  }

  async function handleCopyEmail() {
    if (!detail) return;
    try {
      await navigator.clipboard.writeText(detail.applicant.email);
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 1800);
    } catch {
      // Clipboard API may be unavailable in restricted contexts
    }
  }

  if (loading) {
    return (
      <div className="flex h-full min-h-[480px] items-center justify-center rounded-xl border border-slate-200 bg-white p-8">
        <div className="text-center">
          <div className="mx-auto h-6 w-6 animate-spin rounded-full border-2 border-slate-300 border-t-slate-900" />
          <p className="mt-3 text-sm text-slate-500">
            Loading application details...
          </p>
        </div>
      </div>
    );
  }

  if (error || !detail) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
        {error ?? "Application could not be loaded."}
      </div>
    );
  }

  const currentStageStyle = getStageColorStyle(detail.currentStage.color);
  const attachedTagIds = new Set(detail.tags.map((t) => t.tag.id));
  const suggestedTags = allTags.filter((t) => !attachedTagIds.has(t.id));
  const isPdf =
    detail.resumeMimeType === "application/pdf" ||
    detail.resumeOriginalName.toLowerCase().endsWith(".pdf");

  return (
    <div className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      {/* Header */}
      <div className="border-b border-slate-200 bg-slate-50/70 px-5 py-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-lg font-semibold text-slate-900">
                {detail.applicant.name}
              </h2>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${currentStageStyle.badge}`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${currentStageStyle.dot}`}
                />
                {detail.currentStage.name}
              </span>
            </div>

            <p className="mt-1 text-xs font-medium text-slate-600">
              Applied for{" "}
              <span className="font-semibold text-slate-900">
                {detail.job.title}
              </span>{" "}
              <span className="text-slate-400">•</span> {detail.job.department}{" "}
              <span className="text-slate-400">•</span> {detail.job.location}
            </p>
          </div>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-700"
              aria-label="Close detail panel"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Contact & Applied Date */}
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600">
          <div className="inline-flex items-center gap-1.5">
            <Mail className="h-3.5 w-3.5 text-slate-400" />
            <span>{detail.applicant.email}</span>
            <button
              type="button"
              onClick={handleCopyEmail}
              className="rounded p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
              title="Copy email"
            >
              {copiedEmail ? (
                <Check className="h-3 w-3 text-emerald-600" />
              ) : (
                <Copy className="h-3 w-3" />
              )}
            </button>
          </div>

          <div className="inline-flex items-center gap-1.5">
            <Phone className="h-3.5 w-3.5 text-slate-400" />
            <span>{detail.applicant.phone}</span>
          </div>

          <div className="inline-flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 text-slate-400" />
            <span>
              Applied {formatShortDate(detail.appliedAt)} (
              {formatRelativeTime(detail.appliedAt)})
            </span>
          </div>
        </div>

        {/* Multi-role applicant cross-link */}
        {detail.applicant.applications.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg border border-indigo-200 bg-indigo-50/70 px-3 py-2 text-xs text-indigo-900">
            <span className="font-medium">Also applied to:</span>
            {detail.applicant.applications.map((other) => (
              <button
                key={other.id}
                type="button"
                onClick={() => onSelectApplication(other.id)}
                className="inline-flex items-center gap-1.5 rounded-md border border-indigo-200 bg-white px-2 py-0.5 font-medium text-indigo-700 transition hover:bg-indigo-100"
              >
                {other.job.title}
                <span className="text-[11px] text-indigo-500">
                  ({other.currentStage.name})
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Job-Specific Hiring Pipeline Bar */}
      <div className="border-b border-slate-200 px-5 py-3.5">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            {detail.job.title} Pipeline — Click a stage to move candidate
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {detail.job.stages.map((stage) => {
            const isCurrent = stage.id === detail.currentStageId;
            const isPending = pendingStage?.id === stage.id;
            const style = getStageColorStyle(stage.color);

            return (
              <button
                key={stage.id}
                type="button"
                disabled={isCurrent}
                onClick={() => {
                  setPendingStage(isPending ? null : stage);
                  setActionError(null);
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                  isCurrent
                    ? `${style.badge} cursor-default ring-2 ring-slate-900/15`
                    : isPending
                      ? "border-slate-900 bg-slate-900 text-white"
                      : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isPending ? "bg-white" : style.dot
                  }`}
                />
                {stage.name}
              </button>
            );
          })}
        </div>

        {/* Inline Stage Transition Confirmation Box */}
        {pendingStage && (
          <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3.5">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-800">
              <span>Move from</span>
              <span className="rounded bg-white px-2 py-0.5 font-semibold border border-slate-200">
                {detail.currentStage.name}
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
              <span className="rounded bg-slate-900 px-2 py-0.5 font-semibold text-white">
                {pendingStage.name}
              </span>
            </div>

            <textarea
              value={transitionComment}
              onChange={(e) => setTransitionComment(e.target.value)}
              rows={2}
              placeholder="Optional transition note (recorded in stage history)..."
              className="mt-2.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
            />

            {pendingStage.emailTemplateSubject && (
              <label className="mt-2 flex items-start gap-2 text-xs text-slate-600">
                <input
                  type="checkbox"
                  checked={logSimulatedEmail}
                  onChange={(e) => setLogSimulatedEmail(e.target.checked)}
                  className="mt-0.5 rounded border-slate-300 text-slate-900 focus:ring-slate-900"
                />
                <span>
                  Log simulated candidate email:{" "}
                  <span className="font-medium text-slate-800">
                    &ldquo;{pendingStage.emailTemplateSubject}&rdquo;
                  </span>{" "}
                  <span className="text-slate-400">(not actually sent)</span>
                </span>
              </label>
            )}

            <div className="mt-3 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setPendingStage(null);
                  setTransitionComment("");
                }}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={transitioning}
                onClick={handleConfirmTransition}
                className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-60"
              >
                {transitioning
                  ? "Moving..."
                  : `Confirm Move to ${pendingStage.name}`}
              </button>
            </div>
          </div>
        )}

        {actionError && (
          <div className="mt-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {actionError}
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200 bg-white px-5">
        <button
          type="button"
          onClick={() => setActiveTab("overview")}
          className={`inline-flex items-center gap-1.5 border-b-2 px-3 py-2.5 text-xs font-semibold transition ${
            activeTab === "overview"
              ? "border-slate-900 text-slate-900"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <FileText className="h-3.5 w-3.5" />
          Resume & Cover Letter
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("notes-tags")}
          className={`inline-flex items-center gap-1.5 border-b-2 px-3 py-2.5 text-xs font-semibold transition ${
            activeTab === "notes-tags"
              ? "border-slate-900 text-slate-900"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <MessageSquarePlus className="h-3.5 w-3.5" />
          Notes & Tags
          <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600">
            {detail.notes.length + detail.tags.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("activity")}
          className={`inline-flex items-center gap-1.5 border-b-2 px-3 py-2.5 text-xs font-semibold transition ${
            activeTab === "activity"
              ? "border-slate-900 text-slate-900"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <History className="h-3.5 w-3.5" />
          Activity & Email Logs
          <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600">
            {timelineItems.length}
          </span>
        </button>
      </div>

      {/* Tab Body */}
      <div className="p-5">
        {activeTab === "overview" && (
          <div className="space-y-5">
            {/* Cover Letter */}
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Cover Letter
              </h3>
              {detail.coverLetter ? (
                <div className="mt-2 whitespace-pre-wrap rounded-lg border border-slate-200 bg-slate-50/60 p-3.5 text-sm leading-relaxed text-slate-700">
                  {detail.coverLetter}
                </div>
              ) : (
                <p className="mt-2 rounded-lg border border-dashed border-slate-200 px-3.5 py-3 text-xs italic text-slate-400">
                  Applicant did not include an optional cover letter.
                </p>
              )}
            </div>

            {/* Resume Card & Preview */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Resume ({detail.resumeOriginalName} •{" "}
                  {formatBytes(detail.resumeSizeBytes)})
                </h3>
                <div className="flex items-center gap-2">
                  <a
                    href={`/api/applications/${detail.id}/resume`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Open
                  </a>
                  <a
                    href={`/api/applications/${detail.id}/resume?download=1`}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download
                  </a>
                </div>
              </div>

              {isPdf ? (
                <div className="mt-2 overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                  <iframe
                    src={`/api/applications/${detail.id}/resume`}
                    title={`${detail.applicant.name} Resume`}
                    className="h-[440px] w-full"
                  />
                </div>
              ) : (
                <div className="mt-2 rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
                  Inline preview is available for PDF files. Use{" "}
                  <span className="font-semibold">Download</span> above to open{" "}
                  <span className="font-mono">{detail.resumeOriginalName}</span>.
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === "notes-tags" && (
          <div className="space-y-6">
            {/* Tags Section */}
            <div>
              <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <TagIcon className="h-3.5 w-3.5" />
                Tags
              </h3>

              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                {detail.tags.length === 0 && (
                  <span className="text-xs italic text-slate-400">
                    No tags yet.
                  </span>
                )}
                {detail.tags.map(({ tag }) => (
                  <span
                    key={tag.id}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${getTagColorStyle(
                      tag.color
                    )}`}
                  >
                    {tag.name}
                    <button
                      type="button"
                      onClick={() => handleRemoveTag(tag.id)}
                      className="rounded-full p-0.5 hover:bg-black/10"
                      aria-label={`Remove ${tag.name}`}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>

              {/* Add Tag Input */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleAddTag(newTagName);
                }}
                className="mt-3 flex gap-2"
              >
                <input
                  type="text"
                  value={newTagName}
                  onChange={(e) => setNewTagName(e.target.value)}
                  placeholder="Add tag (e.g. strong-backend, referral)..."
                  className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={savingTag || !newTagName.trim()}
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add
                </button>
              </form>

              {/* Quick suggestions from workspace tags */}
              {suggestedTags.length > 0 && (
                <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] text-slate-400">Quick add:</span>
                  {suggestedTags.map((tag) => (
                    <button
                      key={tag.id}
                      type="button"
                      disabled={savingTag}
                      onClick={() => handleAddTag(tag.name, tag.color)}
                      className="rounded-full border border-dashed border-slate-300 bg-slate-50 px-2 py-0.5 text-[11px] text-slate-600 transition hover:border-slate-400 hover:bg-slate-100"
                    >
                      + {tag.name}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Internal Team Notes */}
            <div className="border-t border-slate-200 pt-5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Internal Team Notes
              </h3>

              <form onSubmit={handleAddNote} className="mt-2.5 space-y-2">
                <textarea
                  value={noteBody}
                  onChange={(e) => setNoteBody(e.target.value)}
                  rows={3}
                  placeholder={`Write an internal note as ${activeReviewer}...`}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                />
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-slate-500">
                    Visible only to Loagma hiring team
                  </span>
                  <button
                    type="submit"
                    disabled={savingNote || !noteBody.trim()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50"
                  >
                    <Send className="h-3.5 w-3.5" />
                    {savingNote ? "Saving..." : "Post Note"}
                  </button>
                </div>
              </form>

              <div className="mt-4 space-y-3">
                {detail.notes.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-slate-200 px-3.5 py-4 text-center text-xs text-slate-400">
                    No internal notes yet. Add the first evaluation note above.
                  </p>
                ) : (
                  detail.notes.map((note) => (
                    <div
                      key={note.id}
                      className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-900">
                          {note.authorName}
                        </span>
                        <span className="text-[11px] text-slate-500">
                          {formatDateTime(note.createdAt)}
                        </span>
                      </div>
                      <p className="mt-1.5 whitespace-pre-wrap text-sm text-slate-700">
                        {note.body}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === "activity" && (
          <div className="space-y-3">
            {timelineItems.length === 0 ? (
              <p className="text-xs text-slate-400">No activity recorded yet.</p>
            ) : (
              timelineItems.map((item) => {
                if (item.kind === "stage") {
                  const h = item.data;
                  return (
                    <div
                      key={item.id}
                      className="rounded-lg border border-slate-200 bg-white p-3.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5 text-xs">
                          <span className="font-semibold text-slate-900">
                            {h.changedBy}
                          </span>
                          <span className="text-slate-500">
                            {h.fromStage
                              ? "moved stage from"
                              : "created application in"}
                          </span>
                          {h.fromStage && (
                            <>
                              <span className="rounded bg-slate-100 px-2 py-0.5 font-medium text-slate-700">
                                {h.fromStage.name}
                              </span>
                              <ArrowRight className="h-3 w-3 text-slate-400" />
                            </>
                          )}
                          <span
                            className={`rounded border px-2 py-0.5 font-medium ${
                              getStageColorStyle(h.toStage.color).badge
                            }`}
                          >
                            {h.toStage.name}
                          </span>
                        </div>
                        <span className="text-[11px] text-slate-400">
                          {formatDateTime(h.changedAt)}
                        </span>
                      </div>
                      {h.comment && (
                        <p className="mt-2 rounded bg-slate-50 px-2.5 py-1.5 text-xs text-slate-600">
                          &ldquo;{h.comment}&rdquo;
                        </p>
                      )}
                    </div>
                  );
                }

                const email = item.data;
                return (
                  <div
                    key={item.id}
                    className="rounded-lg border border-amber-200/80 bg-amber-50/40 p-3.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Mail className="h-3.5 w-3.5 text-amber-700" />
                        <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-800">
                          Simulated Email — Logged Only
                        </span>
                        <span className="text-xs text-slate-600">
                          to{" "}
                          <span className="font-medium text-slate-800">
                            {email.recipientEmail}
                          </span>
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-400">
                        {formatDateTime(email.loggedAt)}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs font-semibold text-slate-900">
                      Subject: {email.subject}
                    </p>
                    <p className="mt-1 text-xs text-slate-600">
                      {email.bodyPreview}
                    </p>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    </div>
  );
}
