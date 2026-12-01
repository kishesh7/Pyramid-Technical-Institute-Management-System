import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const notice = await prisma.notice.findFirst({
      where: {
        OR: [{ id }, { slug: id }],
        status: "PUBLISHED",
        publishedAt: { lte: new Date() },
      },
      select: { attachmentName: true, attachmentData: true },
    });
    if (!notice?.attachmentName || !notice.attachmentData) {
      return NextResponse.json({ success: false, message: "Attachment not found." }, { status: 404 });
    }

    const prefix = "data:application/pdf;base64,";
    if (!notice.attachmentData.startsWith(prefix)) {
      throw new Error("Stored notice attachment has an invalid format.");
    }
    const file = Buffer.from(notice.attachmentData.slice(prefix.length), "base64");
    if (file.length < 5 || file.subarray(0, 5).toString("ascii") !== "%PDF-") {
      throw new Error("Stored notice attachment is not a valid PDF.");
    }

    const encodedName = encodeURIComponent(notice.attachmentName).replace(
      /['()*]/g,
      (character) => `%${character.charCodeAt(0).toString(16).toUpperCase()}`,
    );
    return new Response(file, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="notice.pdf"; filename*=UTF-8''${encodedName}`,
        "Content-Length": String(file.length),
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("GET notice attachment error:", error);
    return NextResponse.json({ success: false, message: "Unable to download attachment." }, { status: 500 });
  }
}
