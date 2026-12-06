
import { redirect } from "next/navigation";
import { checkPermissionCached } from "@/lib/permissions";

export const runtime = "nodejs";

export default async function EnrollmentsLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const access = await checkPermissionCached("enrollments.view");

  if (access.status === 401) {
    redirect("/login");
  }

  if (!access.authorized) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="max-w-md rounded-2xl border border-red-100 bg-white p-8 text-center shadow-sm">
          <div className="mb-4 text-4xl">🔒</div>

          <h1 className="text-xl font-bold text-slate-800">
            Access Denied
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            You do not have permission to access the Enrollments module.
            Please contact your administrator.
          </p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
