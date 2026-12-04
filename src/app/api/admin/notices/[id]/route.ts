import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { checkPermission } from "@/lib/permissions";
import { parseNoticeForm } from "@/lib/notices";

export const runtime = "nodejs";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const access = await checkPermission("notices.edit");
    if (!access.authorized) {
      return NextResponse.json(
        {
          success: false,
          message:
            access.status === 401
              ? "Unauthorized. Please sign in."
              : "You do not have permission to edit notices.",
        },
        { status: access.status },
      );
    }
    const { id } = await params;
    const existing = await prisma.notice.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ success: false, message: "Notice not found." }, { status: 404 });
    }
    let form: FormData;
    try {
      form = await request.formData();
    } catch {
      return NextResponse.json({ success: false, message: "Invalid notice form data." }, { status: 400 });
    }
    const parsed = await parseNoticeForm(form, existing);
    if (!parsed.success) {
      return NextResponse.json({ success: false, message: parsed.message }, { status: 400 });
    }
    const notice = await prisma.notice.update({
      where: { id },
      data: parsed.input,
      select: { id: true, title: true, slug: true, status: true },
    });
    return NextResponse.json({ success: true, notice });
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "P2002") {
      return NextResponse.json({ success: false, message: "A notice with this slug already exists." }, { status: 409 });
    }
    console.error("PATCH admin notice error:", error);
    return NextResponse.json({ success: false, message: "Unable to update notice." }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const access = await checkPermission("notices.delete");
    if (!access.authorized) {
      return NextResponse.json(
        {
          success: false,
          message:
            access.status === 401
              ? "Unauthorized. Please sign in."
              : "You do not have permission to delete notices.",
        },
        { status: access.status },
      );
    }
    const { id } = await params;
    const existing = await prisma.notice.findUnique({ where: { id }, select: { id: true } });
    if (!existing) {
      return NextResponse.json({ success: false, message: "Notice not found." }, { status: 404 });
    }
    await prisma.notice.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE admin notice error:", error);
    return NextResponse.json({ success: false, message: "Unable to delete notice." }, { status: 500 });
  }
}
