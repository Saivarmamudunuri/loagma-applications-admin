import { z } from "zod";

export const createApplicationFieldsSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters")
    .max(120, "Full name is too long"),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Please provide a valid email address"),
  phone: z
    .string()
    .trim()
    .min(7, "Phone number must be at least 7 characters")
    .max(30, "Phone number is too long"),
  jobId: z.string().trim().min(1, "Please select a job"),
  coverLetter: z
    .string()
    .trim()
    .max(5000, "Cover letter must be under 5,000 characters")
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
});

export const transitionStageSchema = z.object({
  toStageId: z.string().trim().min(1, "Target stage is required"),
  changedBy: z.string().trim().min(1, "Reviewer name is required").max(80),
  comment: z
    .string()
    .trim()
    .max(1000, "Transition note is too long")
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  logSimulatedEmail: z.boolean().optional().default(true),
});

export const createNoteSchema = z.object({
  authorName: z.string().trim().min(1, "Author name is required").max(80),
  body: z
    .string()
    .trim()
    .min(1, "Note cannot be empty")
    .max(3000, "Note must be under 3,000 characters"),
});

export const addTagSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Tag name cannot be empty")
    .max(40, "Tag name is too long")
    .transform((v) => v.toLowerCase().replace(/\s+/g, "-")),
  color: z
    .enum(["slate", "indigo", "emerald", "amber", "rose", "cyan"])
    .optional()
    .default("indigo"),
});
