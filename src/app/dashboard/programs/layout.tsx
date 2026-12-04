import PermissionGuard from "@/components/dashboard/PermissionGuard";

export const runtime = "nodejs";

export default function ProgramsLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <PermissionGuard permissionCode="programs.view" moduleName="Programs">
      {children}
    </PermissionGuard>
  );
}
