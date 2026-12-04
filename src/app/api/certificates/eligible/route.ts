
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

    const applications =
      await prisma.enrollmentApplication.findMany({
        where: {
          status: "COMPLETED",
          completedAt: { not: null },
          certificate: null,
        },
        select: {
          id: true,
          fullName: true,
          phone: true,
          email: true,
          completedAt: true,
          program: {
            select: {
              id: true,
              name: true,
            },
          },
        },
        orderBy: {
          completedAt: "desc",
        },
      });

    return NextResponse.json({
      success: true,
      total: applications.length,
      applications,
    });
  } catch (error) {
    console.error("GET eligible certificates error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to retrieve eligible students.",
      },
      { status: 500 }
    );
  }
}
