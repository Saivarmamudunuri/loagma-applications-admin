import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const application = await prisma.application.findUnique({
      where: { id },
      include: {
        applicant: {
          include: {
            applications: {
              where: { id: { not: id } },
              include: {
                job: {
                  select: { id: true, title: true, department: true },
                },
                currentStage: {
                  select: { id: true, name: true, color: true },
                },
              },
              orderBy: { appliedAt: "desc" },
            },
          },
        },
        job: {
          include: {
            stages: {
              orderBy: { position: "asc" },
            },
          },
        },
        currentStage: true,
        stageHistory: {
          include: {
            fromStage: true,
            toStage: true,
          },
          orderBy: { changedAt: "desc" },
        },
        notes: {
          orderBy: { createdAt: "desc" },
        },
        tags: {
          include: {
            tag: true,
          },
          orderBy: { addedAt: "asc" },
        },
        emailLogs: {
          orderBy: { loggedAt: "desc" },
        },
      },
    });

    if (!application) {
      return NextResponse.json(
        { error: "Application not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ application });
  } catch (error) {
    console.error("GET /api/applications/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to load application details" },
      { status: 500 }
    );
  }
}
