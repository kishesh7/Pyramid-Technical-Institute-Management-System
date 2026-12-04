
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { prisma } from "@/lib/prisma";
import {
  sessionCookieName,
  verifySession,
} from "@/lib/session";
import { checkMainAdmin } from "@/lib/permissions";

import DashboardShell from "@/components/dashboard/DashboardShell";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // 1. Read the session cookie
  const cookieStore = await cookies();
  const token = cookieStore.get(sessionCookieName)?.value;

  if (!token) {
    redirect("/login");
  }

  // 2. Verify the session token
  const session = await verifySession(token);

  if (!session) {
    redirect("/login");
  }

  // 3. Find the user and verify their account
  const user = await prisma.user.findUnique({
    where: {
      id: session.userId,
    },
    select: {
      id: true,
      name: true,
      email: true,
      status: true,
      roles: {
        select: {
          role: {
            select: {
              id: true,
              name: true,
              permissions: {
                select: {
                  permission: {
                    select: {
                      code: true,
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  });

  // 4. Reject missing, inactive, or unassigned users
  if (
    !user ||
    user.status !== "ACTIVE" ||
    user.roles.length !== 1
  ) {
    redirect("/login");
  }

  const userRole = user.roles[0].role;
  const permissions = userRole.permissions.map(
    (rolePermission) => rolePermission.permission.code
  );
  const mainAdminAccess = await checkMainAdmin();

  return (
    <DashboardShell
      user={{
        id: user.id,
        name: user.name,
        email: user.email,
        role: userRole.name,
        isMainAdmin: mainAdminAccess.authorized,
      }}
      permissions={[...new Set(permissions)]}
    >
      {children}
    </DashboardShell>
  );
}
