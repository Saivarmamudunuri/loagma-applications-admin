import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { transitionStageSchema } from "@/lib/validation";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();

    const parsed = transitionStageSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid transition payload",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const application = await prisma.application.findUnique({
      where: { id },
      include: {
        applicant: true,
        job: true,
        currentStage: true,
      },
    });

    if (!application) {
      return NextResponse.json(
        { error: "Application not found" },
        { status: 404 }
      );
    }

    if (application.currentStageId === parsed.data.toStageId) {
      return NextResponse.json(
        { error: "Application is already in that stage." },
        { status: 400 }
      );
    }

    // Ensure the target stage belongs to the same job's pipeline
    const targetStage = await prisma.pipelineStage.findFirst({
      where: {
        id: parsed.data.toStageId,
        jobId: application.jobId,
      },
    });

    if (!targetStage) {
      return NextResponse.json(
        { error: "Target stage does not belong to this job's pipeline." },
        { status: 400 }
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      const updatedApp = await tx.application.update({
        where: { id: application.id },
        data: {
          currentStageId: targetStage.id,
        },
        include: {
          currentStage: true,
        },
      });

      const historyEntry = await tx.stageHistory.create({
        data: {
          applicationId: application.id,
          fromStageId: application.currentStageId,
          toStageId: targetStage.id,
          changedBy: parsed.data.changedBy,
          comment: parsed.data.comment,
        },
        include: {
          fromStage: true,
          toStage: true,
        },
      });

      let emailLog = null;
      if (
        parsed.data.logSimulatedEmail &&
        targetStage.emailTemplateSubject &&
        targetStage.emailTemplateBody
      ) {
        emailLog = await tx.emailLog.create({
          data: {
            applicationId: application.id,
            recipientEmail: application.applicant.email,
            subject: targetStage.emailTemplateSubject,
            bodyPreview: targetStage.emailTemplateBody,
            trigger: "STAGE_CHANGE",
            triggeredBy: parsed.data.changedBy,
          },
        });
      }

      return { updatedApp, historyEntry, emailLog };
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error("POST /api/applications/[id]/stage error:", error);
    return NextResponse.json(
      { error: "Failed to transition application stage" },
      { status: 500 }
    );
  }
}
