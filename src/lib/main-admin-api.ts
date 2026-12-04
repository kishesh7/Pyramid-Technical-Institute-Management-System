import { NextResponse } from "next/server";
import { checkMainAdminApi } from "@/lib/permissions";

export async function mainAdminApiDeniedResponse(
  onDatabaseQuery?: (durationMs: number) => void,
) {
  const access = await checkMainAdminApi(onDatabaseQuery);

  if (access.authorized) return null;

  return NextResponse.json(
    {
      success: false,
      message:
        access.setupRequired
          ? "Main Admin setup is incomplete. Apply the approved database migration before managing accounts and roles."
          : access.status === 401
            ? "Unauthorized. Please sign in."
            : "Only the Main Admin can manage accounts and roles.",
    },
    { status: access.status },
  );
}
