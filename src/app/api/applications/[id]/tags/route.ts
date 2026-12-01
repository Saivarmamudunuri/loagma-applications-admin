import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { addTagSchema } from "@/lib/validation";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();

    const parsed = addTagSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid tag",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const existing = await prisma.application.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Application not found" },
        { status: 404 }
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      const tag = await tx.tag.upsert({
        where: { name: parsed.data.name },
        update: {},
        create: {
          name: parsed.data.name,
          color: parsed.data.color,
        },
      });

      await tx.applicationTag.upsert({
        where: {
          applicationId_tagId: {
            applicationId: id,
            tagId: tag.id,
          },
        },
        update: {},
        create: {
          applicationId: id,
          tagId: tag.id,
        },
      });

      await tx.application.update({
        where: { id },
        data: { updatedAt: new Date() },
      });

      return tag;
    });

    return NextResponse.json({ tag: result }, { status: 201 });
  } catch (error) {
    console.error("POST /api/applications/[id]/tags error:", error);
    return NextResponse.json(
      { error: "Failed to add tag" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const tagId = searchParams.get("tagId")?.trim();

    if (!tagId) {
      return NextResponse.json(
        { error: "tagId query parameter is required" },
        { status: 400 }
      );
    }

    await prisma.applicationTag.deleteMany({
      where: {
        applicationId: id,
        tagId,
      },
    });

    return NextResponse.json({ removed: true });
  } catch (error) {
    console.error("DELETE /api/applications/[id]/tags error:", error);
    return NextResponse.json(
      { error: "Failed to remove tag" },
      { status: 500 }
    );
  }
}
