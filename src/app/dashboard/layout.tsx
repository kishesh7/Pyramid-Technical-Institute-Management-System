
import { redirect } from "next/navigation";

import {
  checkMainAdmin,
  getAuthenticatedUser,
} from "@/lib/permissions";

import DashboardShell from "@/components/dashboard/DashboardShell";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [user, mainAdminAccess] = await Promise.all([
    getAuthenticatedUser(),
    checkMainAdmin(),
  ]);

  if (!user || user.roles.length !== 1) {
    redirect("/login");
  }

  const userRole = user.roles[0].role;
  const permissions = userRole.permissions.map(
    (rolePermission) => rolePermission.permission.code
  );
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
