
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { checkPermission } from "@/lib/permissions";

export const runtime = "nodejs";

type DashboardCounts = {
  members: bigint;
  beneficiaries: bigint;
  donors: bigint;
  eligibleCertificates: bigint;
  issuedCertificates: bigint;
  upcomingPrograms: bigint;
  ongoingPrograms: bigint;
  completedPrograms: bigint;
};

async function measureQuery<T>(
  query: () => Promise<T>,
  onComplete: (durationMs: number) => void,
): Promise<T> {
  const startedAt = performance.now();

  try {
    return await query();
  } finally {
    onComplete(performance.now() - startedAt);
  }
}

export async function GET() {
  const requestStartedAt = performance.now();
  let authMs = 0;
  let databaseMs = 0;
  let countsQueryMs = 0;
  let donationsQueryMs = 0;

  try {
    const authStartedAt = performance.now();
    const access = await checkPermission("dashboard.view");
    authMs = performance.now() - authStartedAt;

    if (!access.authorized) {
      console.info("[dashboard-summary] Unauthorized", {
        authMs,
        totalMs: (performance.now() - requestStartedAt).toFixed(1),
      });

      return NextResponse.json(
        {
          success: false,
          message:
            access.status === 401
              ? "Unauthorized. Please sign in."
              : "You do not have permission to view dashboard statistics.",
        },
        { status: access.status },
      );
    }

    const [countRows, donationGroups] = await (async () => {
      const databaseStartedAt = performance.now();

      try {
        return await Promise.all([
          measureQuery(
            () =>
              prisma.$queryRaw<DashboardCounts[]>`
                SELECT
                  (SELECT COUNT(*) FROM \`Member\`
                    WHERE \`status\` = 'ACTIVE') AS \`members\`,
                  (SELECT COUNT(*) FROM \`Beneficiary\`
                    WHERE \`status\` = 'ACTIVE') AS \`beneficiaries\`,
                  (SELECT COUNT(*) FROM \`Donor\`
                    WHERE \`status\` = 'ACTIVE') AS \`donors\`,
                  (SELECT COUNT(*) FROM \`EnrollmentApplication\` AS \`application\`
                    WHERE \`application\`.\`status\` = 'COMPLETED'
                      AND \`application\`.\`completedAt\` IS NOT NULL
                      AND NOT EXISTS (
                        SELECT 1 FROM \`Certificate\` AS \`certificate\`
                        WHERE \`certificate\`.\`enrollmentId\` = \`application\`.\`id\`
                      )) AS \`eligibleCertificates\`,
                  (SELECT COUNT(*) FROM \`Certificate\`) AS \`issuedCertificates\`,
                  \`programCounts\`.\`upcomingPrograms\`,
                  \`programCounts\`.\`ongoingPrograms\`,
                  \`programCounts\`.\`completedPrograms\`
                FROM (
                  SELECT
                    COUNT(CASE WHEN \`program\`.\`trainingStatus\` = 'UPCOMING' THEN 1 END) AS \`upcomingPrograms\`,
                    COUNT(CASE WHEN \`program\`.\`trainingStatus\` = 'ONGOING' THEN 1 END) AS \`ongoingPrograms\`,
                    COUNT(CASE WHEN \`program\`.\`trainingStatus\` = 'COMPLETED' THEN 1 END) AS \`completedPrograms\`
                  FROM \`Program\` AS \`program\`
                  INNER JOIN \`Project\` AS \`project\`
                    ON \`project\`.\`id\` = \`program\`.\`projectId\`
                  WHERE \`program\`.\`status\` = 'ACTIVE'
                    AND \`project\`.\`status\` IN ('PLANNING', 'ACTIVE', 'COMPLETED')
                ) AS \`programCounts\`
              `,
            (durationMs) => {
              countsQueryMs = durationMs;
            },
          ),
          measureQuery(
            () =>
              prisma.donation.groupBy({
                by: ["currency"],
                _sum: { amount: true },
                _count: { _all: true },
                orderBy: { currency: "asc" },
              }),
            (durationMs) => {
              donationsQueryMs = durationMs;
            },
          ),
        ]);
      } finally {
        databaseMs = performance.now() - databaseStartedAt;
      }
    })();

    const counts = countRows[0];
    if (!counts) {
      throw new Error("Dashboard count query returned no result.");
    }

    console.info("[dashboard-summary] Performance", {
      status: 200,
      authMs,
      databaseMs,
      countsQueryMs,
      donationsQueryMs,
      totalMs: (performance.now() - requestStartedAt).toFixed(1),
    });

    return NextResponse.json({
      success: true,
      summary: {
        members: Number(counts.members),
        beneficiaries: Number(counts.beneficiaries),
        donors: Number(counts.donors),
        programs: {
          upcoming: Number(counts.upcomingPrograms),
          ongoing: Number(counts.ongoingPrograms),
          completed: Number(counts.completedPrograms),
        },
        donations: donationGroups.map((group) => ({
          currency: group.currency,
          total: group._sum.amount?.toString() ?? "0",
          count: group._count._all,
        })),
        certificates: {
          eligible: Number(counts.eligibleCertificates),
          issued: Number(counts.issuedCertificates),
        },
      },
    });
  } catch (error) {
    console.error("[dashboard-summary] Error:", error);
    console.info("[dashboard-summary] Performance", {
      status: 500,
      authMs,
      databaseMs,
      countsQueryMs,
      donationsQueryMs,
      totalMs: (performance.now() - requestStartedAt).toFixed(1),
    });

    return NextResponse.json(
      {
        success: false,
        message: "Unable to load dashboard statistics.",
      },
      { status: 500 },
    );
  }
}
