import { NextRequest, NextResponse } from "next/server";
import { readFile } from "node:fs/promises";
import { prisma } from "@/lib/prisma";
import { getResumeAbsolutePath } from "@/lib/pdf";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const isDownload = searchParams.get("download") === "1";

    const application = await prisma.application.findUnique({
      where: { id },
      select: {
        resumeOriginalName: true,
        resumeStoredName: true,
        resumeMimeType: true,
      },
    });

    if (!application) {
      return NextResponse.json(
        { error: "Application not found" },
        { status: 404 }
      );
    }

    const filePath = getResumeAbsolutePath(application.resumeStoredName);
    const fileBuffer = await readFile(filePath);

    const disposition = isDownload ? "attachment" : "inline";

    return new NextResponse(new Uint8Array(fileBuffer), {
      status: 200,
      headers: {
        "Content-Type": application.resumeMimeType || "application/pdf",
        "Content-Disposition": `${disposition}; filename="${application.resumeOriginalName}"`,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, max-age=60",
      },
    });
  } catch (error) {
    console.error("GET /api/applications/[id]/resume error:", error);
    return NextResponse.json(
      { error: "Resume file not found on disk" },
      { status: 404 }
    );
  }
}
