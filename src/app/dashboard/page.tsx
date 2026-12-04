import PermissionGuard from "@/components/dashboard/PermissionGuard";
import DashboardHome from "./DashboardHome";

export const runtime = "nodejs";

export default function DashboardPage() {
  return (
    <PermissionGuard permissionCode="dashboard.view" moduleName="Dashboard">
      <DashboardHome />
    </PermissionGuard>
  );
}
