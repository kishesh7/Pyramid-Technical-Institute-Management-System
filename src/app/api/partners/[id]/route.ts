import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { checkPermission } from "@/lib/permissions";

export const runtime = "nodejs";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const access = await checkPermission("partners.delete");

    if (!access.authorized) {
      return NextResponse.json(
        {
          success: false,
          message:
            access.status === 401
              ? "Unauthorized. Please sign in."
              : "You do not have permission to delete partners.",
        },
        { status: access.status }
      );
    }

    const { id } = await params;
    const existing = await prisma.partner.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      return NextResponse.json(
        { success: false, message: "Partner not found." },
        { status: 404 }
      );
    }

    await prisma.partner.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE partner error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to delete partner." },
      { status: 500 }
    );
  }
}
