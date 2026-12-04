
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { checkPermission } from "@/lib/permissions";

export const runtime = "nodejs";

export async function GET() {
  try {
    const access = await checkPermission("certificates.view");

    if (!access.authorized) {
      return NextResponse.json(
        {
          success: false,
          message:
            access.status === 401
              ? "Unauthorized. Please sign in."
              : "You do not have permission to view certificates.",
        },
        { status: access.status }
      );
    }

    const certificates = await prisma.certificate.findMany({
      include: {
        enrollment: {
          select: {
            phone: true,
            email: true,
            passportPhotoUrl: true,
          },
        },
      },
      orderBy: {
        issueDate: "desc",
      },
    });

    return NextResponse.json({
      success: true,
      total: certificates.length,
      certificates,
    });
  } catch (error) {
    console.error("GET certificates error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to retrieve certificates.",
      },
      { status: 500 }
    );
  }
}
