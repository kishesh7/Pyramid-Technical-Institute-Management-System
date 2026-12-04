import PermissionGuard from "@/components/dashboard/PermissionGuard";

export const runtime = "nodejs";

export default function DonorsLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <PermissionGuard permissionCode="donors.view" moduleName="Donors">
      {children}
    </PermissionGuard>
  );
}
