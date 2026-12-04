import { redirect } from "next/navigation";
import { checkMainAdmin } from "@/lib/permissions";

export default async function MainAdminGuard({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const access = await checkMainAdmin();

  if (access.status === 401) {
    redirect("/login");
  }

  if (!access.authorized) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="max-w-md rounded-2xl border border-red-100 bg-white p-8 text-center shadow-sm">
          <div className="mb-4 text-4xl">🔒</div>
          <h1 className="text-xl font-bold text-slate-800">Access Denied</h1>
          <p className="mt-2 text-sm text-slate-500">
            {access.setupRequired
              ? "Main Admin setup is incomplete. Apply the approved database migration and designate a Main Admin account before managing users and roles."
              : "Only the Main Admin can manage dashboard accounts and roles."}
          </p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
