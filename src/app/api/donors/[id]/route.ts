import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { checkPermission } from "@/lib/permissions";

export const runtime = "nodejs";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const access = await checkPermission("donors.delete");

    if (!access.authorized) {
      return NextResponse.json(
        {
          success: false,
          message:
            access.status === 401
              ? "Unauthorized. Please sign in."
              : "You do not have permission to delete donors.",
        },
        { status: access.status }
      );
    }

    const { id } = await params;
    const existing = await prisma.donor.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      return NextResponse.json(
        { success: false, message: "Donor not found." },
        { status: 404 }
      );
    }

    await prisma.donor.update({
      where: { id },
      data: { status: "INACTIVE" },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE donor error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to remove donor." },
      { status: 500 }
    );
  }
}
