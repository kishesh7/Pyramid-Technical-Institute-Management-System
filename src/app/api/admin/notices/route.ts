import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-auth";
import { parseNoticeForm } from "@/lib/notices";

export const runtime = "nodejs";

export async function GET() {
  try {
    if (!(await requireAdmin())) {
      return NextResponse.json({ success: false, message: "Unauthorized. Please sign in." }, { status: 401 });
    }
    const notices = await prisma.notice.findMany({
      select: {
        id: true,
        title: true,
        slug: true,
        description: true,
        category: true,
        status: true,
        pinned: true,
        publishedAt: true,
        attachmentName: true,
      },
      orderBy: [{ updatedAt: "desc" }],
    });
    return NextResponse.json({ success: true, notices }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("GET admin notices error:", error);
    return NextResponse.json({ success: false, message: "Unable to load notices." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    if (!(await requireAdmin())) {
      return NextResponse.json({ success: false, message: "Unauthorized. Please sign in." }, { status: 401 });
    }
    let form: FormData;
    try {
      form = await request.formData();
    } catch {
      return NextResponse.json({ success: false, message: "Invalid notice form data." }, { status: 400 });
    }
    const parsed = await parseNoticeForm(form);
    if (!parsed.success) {
      return NextResponse.json({ success: false, message: parsed.message }, { status: 400 });
    }
    const notice = await prisma.notice.create({
      data: parsed.input,
      select: { id: true, title: true, slug: true, status: true },
    });
    return NextResponse.json({ success: true, notice }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "P2002") {
      return NextResponse.json({ success: false, message: "A notice with this title or slug already exists." }, { status: 409 });
    }
    console.error("POST admin notice error:", error);
    return NextResponse.json({ success: false, message: "Unable to create notice." }, { status: 500 });
  }
}
