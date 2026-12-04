
import "server-only";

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
  status: string;
  roles: {
    role: {
      permissions: {
        permission: {
          code: string;
        };
      }[];
    };
  }[];
};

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

async function getAuthenticatedUser(): Promise<AuthenticatedUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(sessionCookieName)?.value;

  if (!token) return null;

  const session = await verifySession(token);
  if (!session) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: {
      id: true,
      status: true,
      roles: {
        select: {
          role: {
            select: {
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
}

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
