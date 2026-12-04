
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { checkPermission } from "@/lib/permissions";

export const runtime = "nodejs";

export async function GET() {
  const access = await checkPermission("dashboard.view");

  if (!access.authorized) {
    return NextResponse.json(
      {
        success: false,
        message:
          access.status === 401
            ? "Unauthorized. Please sign in."
            : "You do not have permission to check database status.",
      },
      { status: access.status },
    );
  }

  try {
    const result = await prisma.$queryRaw<
      { connected: bigint }[]
    >`SELECT 1 AS connected`;

    return NextResponse.json({
      success: true,
      message: "TiDB Cloud connected successfully!",
      result: result.map((row) => ({
        connected: Number(row.connected),
      })),
    });
  } catch (error) {
    console.error("DATABASE ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Unable to test the database connection.",
      },
      { status: 500 }
    );
  }
}
