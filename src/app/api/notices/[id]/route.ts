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
      select: {
        id: true,
        title: true,
        slug: true,
        description: true,
        category: true,
        pinned: true,
        publishedAt: true,
        attachmentName: true,
      },
    });
    if (!notice) {
      return NextResponse.json(
        { success: false, message: "Notice not found." },
        { status: 404 },
      );
    }
    return NextResponse.json(
      { success: true, notice },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("GET notice detail error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to load notice." },
      { status: 500 },
    );
  }
}
