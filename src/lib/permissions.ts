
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

async function getSessionUserId(): Promise<string | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(sessionCookieName)?.value;

  if (!token) return null;

  const session = await verifySession(token);
  return session?.userId ?? null;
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
): Promise<PermissionCheckResult> {
  try {
    const user = await getAuthenticatedUser();

    if (!user) {
      return { authorized: false, status: 401 };
    }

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

    const mainAdmin = await prisma.user.findUnique({
      where: { id: user.id },
      select: { mainAdminSlot: true },
    });

    if (mainAdmin?.mainAdminSlot !== 1) {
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
