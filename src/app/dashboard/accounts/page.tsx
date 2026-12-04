import MainAdminGuard from "@/components/dashboard/MainAdminGuard";
import AccountsAdmin from "./AccountsAdmin";

export const runtime = "nodejs";

export default function AccountsPage() {
  return (
    <MainAdminGuard>
      <AccountsAdmin />
    </MainAdminGuard>
  );
}
