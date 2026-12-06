
import { redirect } from "next/navigation";

import MembersPage from "@/components/dashboard/members/page";
import { checkPermissionCached } from "@/lib/permissions";

export const runtime = "nodejs";

export default async function DashboardMembersPage() {
  const access = await checkPermissionCached("members.view");

  // User is not logged in or session is invalid
  if (access.status === 401) {
    redirect("/login");
  }

  // User is logged in but lacks permission
  if (!access.authorized) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="max-w-md rounded-2xl border border-red-100 bg-white p-8 text-center shadow-sm">
          <div className="mb-4 text-4xl">🔒</div>

          <h1 className="text-xl font-bold text-slate-800">
            Access Denied
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            You do not have permission to access the Members module.
            Please contact your administrators.
          </p>
        </div>
      </div>
    );
  }

  return <MembersPage />;
}
