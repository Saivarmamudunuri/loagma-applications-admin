export const TEAM_REVIEWERS = [
  "Aarav Mehta (Founder)",
  "Priya Nair (Engineering)",
  "Rohan Kapoor (Sales Lead)",
  "Maya Lin (Operations)",
] as const;

export const STAGE_COLORS: Record<
  string,
  { badge: string; dot: string; border: string }
> = {
  slate: {
    badge: "bg-slate-100 text-slate-700 border-slate-200",
    dot: "bg-slate-500",
    border: "border-slate-300",
  },
  blue: {
    badge: "bg-blue-50 text-blue-700 border-blue-200",
    dot: "bg-blue-500",
    border: "border-blue-300",
  },
  amber: {
    badge: "bg-amber-50 text-amber-800 border-amber-200",
    dot: "bg-amber-500",
    border: "border-amber-300",
  },
  purple: {
    badge: "bg-purple-50 text-purple-700 border-purple-200",
    dot: "bg-purple-500",
    border: "border-purple-300",
  },
  emerald: {
    badge: "bg-emerald-50 text-emerald-700 border-emerald-200",
    dot: "bg-emerald-500",
    border: "border-emerald-300",
  },
  rose: {
    badge: "bg-rose-50 text-rose-700 border-rose-200",
    dot: "bg-rose-500",
    border: "border-rose-300",
  },
};

export function getStageColorStyle(color: string) {
  return STAGE_COLORS[color] ?? STAGE_COLORS.slate;
}

export const TAG_COLORS: Record<string, string> = {
  slate: "bg-slate-100 text-slate-700 border-slate-200",
  indigo: "bg-indigo-50 text-indigo-700 border-indigo-200",
  emerald: "bg-emerald-50 text-emerald-700 border-emerald-200",
  amber: "bg-amber-50 text-amber-800 border-amber-200",
  rose: "bg-rose-50 text-rose-700 border-rose-200",
  cyan: "bg-cyan-50 text-cyan-700 border-cyan-200",
};

export function getTagColorStyle(color: string) {
  return TAG_COLORS[color] ?? TAG_COLORS.slate;
}
