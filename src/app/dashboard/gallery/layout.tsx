import PermissionGuard from "@/components/dashboard/PermissionGuard";

export const runtime = "nodejs";

export default function GalleryLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <PermissionGuard permissionCode="gallery.view" moduleName="Gallery">
      {children}
    </PermissionGuard>
  );
}
