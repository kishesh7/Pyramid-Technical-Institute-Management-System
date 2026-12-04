import PermissionGuard from "@/components/dashboard/PermissionGuard";

export const runtime = "nodejs";

export default function PartnersLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <PermissionGuard permissionCode="partners.view" moduleName="Partners">
      {children}
    </PermissionGuard>
  );
}
