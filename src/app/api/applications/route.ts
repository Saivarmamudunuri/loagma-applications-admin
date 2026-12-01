import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  ALLOWED_RESUME_MIME_TYPES,
  MAX_RESUME_SIZE_BYTES,
  saveUploadedResume,
} from "@/lib/pdf";
import { createApplicationFieldsSchema } from "@/lib/validation";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search")?.trim() ?? "";
    const jobId = searchParams.get("jobId")?.trim() ?? "";
    const stageId = searchParams.get("stageId")?.trim() ?? "";
    const tag = searchParams.get("tag")?.trim() ?? "";
    const sort = searchParams.get("sort")?.trim() ?? "newest";

    const where: Prisma.ApplicationWhereInput = {};

    if (jobId) {
      where.jobId = jobId;
    }

    if (stageId) {
      where.currentStageId = stageId;
    }

    if (tag) {
      where.tags = {
        some: {
          tag: {
            name: tag,
          },
        },
      };
    }

    if (search) {
      // Note: SQLite LIKE is case-insensitive for ASCII; Prisma SQLite does not support `mode: "insensitive"`.
      where.OR = [
        { applicant: { name: { contains: search } } },
        { applicant: { email: { contains: search } } },
        { applicant: { phone: { contains: search } } },
        { coverLetter: { contains: search } },
      ];
    }

    let orderBy: Prisma.ApplicationOrderByWithRelationInput = {
      appliedAt: "desc",
    };
    if (sort === "updated") {
      orderBy = { updatedAt: "desc" };
    } else if (sort === "name") {
      orderBy = { applicant: { name: "asc" } };
    }

    const applications = await prisma.application.findMany({
      where,
      orderBy,
      include: {
        applicant: true,
        job: {
          select: {
            id: true,
            slug: true,
            title: true,
            department: true,
            location: true,
          },
        },
        currentStage: true,
        tags: {
          include: {
            tag: true,
          },
          orderBy: { addedAt: "asc" },
        },
        _count: {
          select: {
            notes: true,
            stageHistory: true,
          },
        },
      },
    });

    return NextResponse.json({ applications });
  } catch (error) {
    console.error("GET /api/applications error:", error);
    return NextResponse.json(
      { error: "Failed to load applications" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();

    const parsed = createApplicationFieldsSchema.safeParse({
      name: formData.get("name"),
      email: formData.get("email"),
      phone: formData.get("phone"),
      jobId: formData.get("jobId"),
      coverLetter: formData.get("coverLetter") ?? undefined,
    });

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Validation failed",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const resumeFile = formData.get("resume");
    if (!(resumeFile instanceof File) || resumeFile.size === 0) {
      return NextResponse.json(
        { error: "Please upload a resume file (PDF, DOC, DOCX, or TXT)." },
        { status: 400 }
      );
    }

    if (resumeFile.size > MAX_RESUME_SIZE_BYTES) {
      return NextResponse.json(
        { error: "Resume file exceeds the 5 MB limit." },
        { status: 400 }
      );
    }

    const ext = resumeFile.name.split(".").pop()?.toLowerCase() ?? "";
    const allowedExts = new Set(["pdf", "doc", "docx", "txt"]);
    const mimeType = resumeFile.type || "application/octet-stream";

    if (!ALLOWED_RESUME_MIME_TYPES.has(mimeType) && !allowedExts.has(ext)) {
      return NextResponse.json(
        { error: "Unsupported file type. Please upload PDF, DOC, DOCX, or TXT." },
        { status: 400 }
      );
    }

    const job = await prisma.job.findUnique({
      where: { id: parsed.data.jobId },
      include: {
        stages: {
          orderBy: { position: "asc" },
        },
      },
    });

    if (!job) {
      return NextResponse.json(
        { error: "Selected job was not found." },
        { status: 404 }
      );
    }

    if (job.status !== "OPEN") {
      return NextResponse.json(
        { error: "This job is no longer accepting applications." },
        { status: 400 }
      );
    }

    const initialStage =
      job.stages.find((s) => s.isDefault) ?? job.stages[0];

    if (!initialStage) {
      return NextResponse.json(
        { error: "Job pipeline has no configured stages." },
        { status: 500 }
      );
    }

    // Check if applicant already applied for this specific job
    const existingApplicant = await prisma.applicant.findUnique({
      where: { email: parsed.data.email },
      include: {
        applications: {
          where: { jobId: job.id },
          select: { id: true },
        },
      },
    });

    if (existingApplicant && existingApplicant.applications.length > 0) {
      return NextResponse.json(
        {
          error: `An application with email ${parsed.data.email} already exists for ${job.title}.`,
        },
        { status: 409 }
      );
    }

    const arrayBuffer = await resumeFile.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const { storedName, sanitizedOriginal } = await saveUploadedResume(
      resumeFile.name,
      buffer
    );

    const created = await prisma.$transaction(async (tx) => {
      const applicant = await tx.applicant.upsert({
        where: { email: parsed.data.email },
        update: {
          name: parsed.data.name,
          phone: parsed.data.phone,
        },
        create: {
          name: parsed.data.name,
          email: parsed.data.email,
          phone: parsed.data.phone,
        },
      });

      const application = await tx.application.create({
        data: {
          applicantId: applicant.id,
          jobId: job.id,
          currentStageId: initialStage.id,
          resumeOriginalName: sanitizedOriginal,
          resumeStoredName: storedName,
          resumeMimeType:
            mimeType !== "application/octet-stream"
              ? mimeType
              : ext === "pdf"
                ? "application/pdf"
                : "text/plain",
          resumeSizeBytes: buffer.length,
          coverLetter: parsed.data.coverLetter,
        },
      });

      await tx.stageHistory.create({
        data: {
          applicationId: application.id,
          fromStageId: null,
          toStageId: initialStage.id,
          changedBy: "Public Intake Form",
          comment: "Submitted via public application form",
        },
      });

      if (initialStage.emailTemplateSubject && initialStage.emailTemplateBody) {
        await tx.emailLog.create({
          data: {
            applicationId: application.id,
            recipientEmail: applicant.email,
            subject: initialStage.emailTemplateSubject,
            bodyPreview: initialStage.emailTemplateBody,
            trigger: "APPLICATION_RECEIVED",
            triggeredBy: "System (Public Intake)",
          },
        });
      }

      return application;
    });

    return NextResponse.json(
      { applicationId: created.id, message: "Application submitted!" },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/applications error:", error);
    return NextResponse.json(
      { error: "Failed to submit application" },
      { status: 500 }
    );
  }
}
