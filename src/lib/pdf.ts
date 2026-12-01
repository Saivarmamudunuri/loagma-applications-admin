import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";

export const RESUME_STORAGE_DIR = path.join(process.cwd(), "storage", "resumes");

export const MAX_RESUME_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export const ALLOWED_RESUME_MIME_TYPES = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "text/plain",
]);

export async function ensureResumeStorageDir() {
  await mkdir(RESUME_STORAGE_DIR, { recursive: true });
}

export function sanitizeFilename(originalName: string): string {
  const base = path.basename(originalName).replace(/[^a-zA-Z0-9._-]/g, "_");
  return base.slice(0, 120) || "resume.pdf";
}

export async function saveUploadedResume(
  originalName: string,
  buffer: Buffer
): Promise<{ storedName: string; sanitizedOriginal: string }> {
  await ensureResumeStorageDir();
  const sanitizedOriginal = sanitizeFilename(originalName);
  const storedName = `${crypto.randomUUID()}-${sanitizedOriginal}`;
  const fullPath = path.join(RESUME_STORAGE_DIR, storedName);
  await writeFile(fullPath, buffer);
  return { storedName, sanitizedOriginal };
}

export function getResumeAbsolutePath(storedName: string): string {
  // Prevent path traversal by resolving against RESUME_STORAGE_DIR and checking prefix
  const safeName = path.basename(storedName);
  const resolved = path.resolve(RESUME_STORAGE_DIR, safeName);
  if (!resolved.startsWith(path.resolve(RESUME_STORAGE_DIR))) {
    throw new Error("Invalid resume path");
  }
  return resolved;
}

function escapePdfText(text: string): string {
  return text
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)")
    .replace(/[^\x20-\x7E]/g, " ");
}

/**
 * Generates a valid, self-contained single-page PDF 1.4 document with zero external dependencies.
 * Used by the seed script so every seeded application has a real renderable PDF resume on disk.
 */
export function buildSampleResumePdf(lines: string[]): Buffer {
  const textCommands: string[] = ["BT", "/F1 14 Tf", "50 750 Td"];

  lines.forEach((line, idx) => {
    if (idx === 0) {
      textCommands.push(`(${escapePdfText(line)}) Tj`);
      textCommands.push("/F1 10 Tf");
      textCommands.push("0 -22 Td");
    } else {
      textCommands.push(`(${escapePdfText(line)}) Tj`);
      textCommands.push("0 -16 Td");
    }
  });
  textCommands.push("ET");

  const streamContent = textCommands.join("\n");

  const objects: string[] = [
    "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
    "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
    "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n",
    `4 0 obj\n<< /Length ${Buffer.byteLength(streamContent, "utf8")} >>\nstream\n${streamContent}\nendstream\nendobj\n`,
    "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
  ];

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [0];

  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, "utf8"));
    pdf += obj;
  }

  const xrefOffset = Buffer.byteLength(pdf, "utf8");
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += "0000000000 65535 f \n";
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }

  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return Buffer.from(pdf, "utf8");
}
