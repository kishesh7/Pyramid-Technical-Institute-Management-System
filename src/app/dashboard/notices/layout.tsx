import PermissionGuard from "@/components/dashboard/PermissionGuard";

export const runtime = "nodejs";

export default function NoticesLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <PermissionGuard permissionCode="notices.view" moduleName="Notices">
      {children}
    </PermissionGuard>
  );
}
