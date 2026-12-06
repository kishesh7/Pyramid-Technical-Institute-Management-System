
import "server-only";

import { cache } from "react";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import {
  sessionCookieName,
  verifySession,
} from "@/lib/session";

type PermissionCheckResult =
  | {
      authorized: true;
      status: 200;
    }
  | {
      authorized: false;
      status: 401 | 403;
      setupRequired?: true;
    };

type AuthenticatedUser = {
  id: string;
  name: string;
  email: string;
  status: string;
  mainAdminSlot?: number | null;
  roles: {
    role: {
      name: string;
      permissions: {
        permission: {
          code: string;
        };
      }[];
    };
  }[];
};

type PermissionLookupRow = {
  status: string;
  roleCount: number | bigint | string;
  hasPermission: number | bigint | string;
};

export type PermissionCheckTiming = {
  onSessionVerification?: (durationMs: number) => void;
  onAuthentication?: (durationMs: number) => void;
  onDatabaseQuery?: (durationMs: number) => void;
  onPermissionVerification?: (durationMs: number) => void;
};

async function getSessionUserId(
  onSessionVerification?: (durationMs: number) => void,
): Promise<string | null> {
  const startedAt = performance.now();

  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(sessionCookieName)?.value;

    if (!token) return null;

    const session = await verifySession(token);
    return session?.userId ?? null;
  } finally {
    onSessionVerification?.(performance.now() - startedAt);
  }
}

function isMissingMainAdminMarker(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "P2022" &&
    "message" in error &&
    typeof error.message === "string" &&
    error.message.toLowerCase().includes("mainadminslot")
  );
}

export const getAuthenticatedUser = cache(
  async (): Promise<AuthenticatedUser | null> => {
    const userId = await getSessionUserId();
    if (!userId) return null;

    try {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          name: true,
          email: true,
          status: true,
          mainAdminSlot: true,
          roles: {
            select: {
              role: {
                select: {
                  name: true,
                  permissions: {
                    select: {
                      permission: {
                        select: { code: true },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      });

      return user?.status === "ACTIVE" ? user : null;
    } catch (error) {
      if (!isMissingMainAdminMarker(error)) {
        throw error;
      }
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        status: true,
        roles: {
          select: {
            role: {
              select: {
                name: true,
                permissions: {
                  select: {
                    permission: {
                      select: { code: true },
                    },
                  },
                },
              },
            },
          },
        },
      },
    });

    return user?.status === "ACTIVE" ? user : null;
  },
);

export async function checkPermission(
  permissionCode: string,
  timing?: PermissionCheckTiming,
): Promise<PermissionCheckResult> {
  const startedAt = performance.now();
  let sessionVerificationMs = 0;
  let databaseQueryMs = 0;
  let permissionVerificationMs = 0;

  try {
    const authenticationStartedAt = performance.now();
    let userId: string | null = null;
    let user: PermissionLookupRow | undefined;

    try {
      userId = await getSessionUserId((durationMs) => {
        sessionVerificationMs = durationMs;
        timing?.onSessionVerification?.(durationMs);
      });

      if (!userId) {
        return { authorized: false, status: 401 };
      }

      const queryStartedAt = performance.now();

      try {
        [user] = await prisma.$queryRaw<PermissionLookupRow[]>`
          SELECT
            u.\`status\` AS \`status\`,
            (
              SELECT COUNT(*)
              FROM \`UserRole\` AS ur
              WHERE ur.\`userId\` = u.\`id\`
            ) AS \`roleCount\`,
            CASE WHEN EXISTS (
              SELECT 1
              FROM \`UserRole\` AS ur
              INNER JOIN \`RolePermission\` AS rp
                ON rp.\`roleId\` = ur.\`roleId\`
              INNER JOIN \`Permission\` AS p
                ON p.\`id\` = rp.\`permissionId\`
              WHERE ur.\`userId\` = u.\`id\`
                AND p.\`code\` = ${permissionCode}
            ) THEN 1 ELSE 0 END AS \`hasPermission\`
          FROM \`User\` AS u
          WHERE u.\`id\` = ${userId}
          LIMIT 1
        `;
      } finally {
        databaseQueryMs = performance.now() - queryStartedAt;
        timing?.onDatabaseQuery?.(databaseQueryMs);
      }
    } finally {
      timing?.onAuthentication?.(performance.now() - authenticationStartedAt);
    }

    if (!user || user.status !== "ACTIVE") {
      return { authorized: false, status: 401 };
    }

    const permissionStartedAt = performance.now();

    try {
      if (Number(user.roleCount) !== 1) {
        return { authorized: false, status: 403 };
      }

      if (Number(user.hasPermission) === 1) {
        return { authorized: true, status: 200 };
      }

      return { authorized: false, status: 403 };
    } finally {
      permissionVerificationMs = performance.now() - permissionStartedAt;
      timing?.onPermissionVerification?.(permissionVerificationMs);
    }
  } catch (error) {
    console.error("Permission check failed:", error);
    return { authorized: false, status: 401 };
  } finally {
    const durationMs = performance.now() - startedAt;

    if (durationMs >= 100) {
      console.info("[auth] Slow permission check", {
        event: "auth.slow_permission_check",
        permissionCode,
        sessionVerificationMs: Number(sessionVerificationMs.toFixed(2)),
        databaseQueryMs: Number(databaseQueryMs.toFixed(2)),
        permissionVerificationMs: Number(
          permissionVerificationMs.toFixed(2),
        ),
        durationMs: Number(durationMs.toFixed(2)),
      });
    }
  }
}

export async function checkPermissionCached(
  permissionCode: string,
): Promise<PermissionCheckResult> {
  try {
    const user = await getAuthenticatedUser();

    if (!user) return { authorized: false, status: 401 };
    if (user.roles.length !== 1) {
      return { authorized: false, status: 403 };
    }

    if (
      user.roles[0].role.permissions.some(
        ({ permission }) => permission.code === permissionCode,
      )
    ) {
      return { authorized: true, status: 200 };
    }

    return { authorized: false, status: 403 };
  } catch (error) {
    console.error("Permission check failed:", error);
    return { authorized: false, status: 401 };
  }
}

export async function checkMainAdmin(): Promise<PermissionCheckResult> {
  try {
    const user = await getAuthenticatedUser();

    if (!user) {
      return { authorized: false, status: 401 };
    }

    if (user.roles.length !== 1) {
      return { authorized: false, status: 403 };
    }

    if (user.mainAdminSlot === undefined) {
      return { authorized: false, status: 403, setupRequired: true };
    }

    if (user.mainAdminSlot !== 1) {
      return { authorized: false, status: 403 };
    }

    return { authorized: true, status: 200 };
  } catch (error) {
    if (isMissingMainAdminMarker(error)) {
      return { authorized: false, status: 403, setupRequired: true };
    }

    console.error("Main Admin check failed:", error);
    return { authorized: false, status: 401 };
  }
}

export async function checkMainAdminApi(
  onDatabaseQuery?: (durationMs: number) => void,
): Promise<PermissionCheckResult> {
  try {
    const userId = await getSessionUserId();

    if (!userId) {
      return { authorized: false, status: 401 };
    }

    const queryStartedAt = performance.now();
    let user;

    try {
      user = await prisma.user.findUnique({
        where: { id: userId },
        select: {
          status: true,
          mainAdminSlot: true,
          roles: { select: { roleId: true } },
        },
      });
    } finally {
      onDatabaseQuery?.(performance.now() - queryStartedAt);
    }

    if (!user || user.status !== "ACTIVE") {
      return { authorized: false, status: 401 };
    }

    if (user.roles.length !== 1 || user.mainAdminSlot !== 1) {
      return { authorized: false, status: 403 };
    }

    return { authorized: true, status: 200 };
  } catch (error) {
    if (isMissingMainAdminMarker(error)) {
      return { authorized: false, status: 403, setupRequired: true };
    }

    console.error("Main Admin API check failed:", error);
    return { authorized: false, status: 401 };
  }
}
