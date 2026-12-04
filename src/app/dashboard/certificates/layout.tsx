import PermissionGuard from "@/components/dashboard/PermissionGuard";

export const runtime = "nodejs";

export default function CertificatesLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <PermissionGuard
      permissionCode="certificates.view"
      moduleName="Certificates"
    >
      {children}
    </PermissionGuard>
  );
}
