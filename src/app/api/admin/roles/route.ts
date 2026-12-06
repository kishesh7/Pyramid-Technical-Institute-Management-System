import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { mainAdminApiDeniedResponse } from "@/lib/main-admin-api";

export const runtime = "nodejs";

async function measureQuery<T>(
  query: () => Promise<T>,
  onComplete: (durationMs: number) => void,
): Promise<T> {
  const startedAt = performance.now();

  try {
    return await query();
  } finally {
    onComplete(performance.now() - startedAt);
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasPrismaCode(error: unknown, code: string) {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === code
  );
}

function parsePermissionCodes(value: unknown): string[] | null {
  if (!Array.isArray(value) || value.length > 200) {
    return null;
  }

  const codes: string[] = [];
  for (const code of value) {
    if (typeof code !== "string" || !code.trim()) {
      return null;
    }
    codes.push(code.trim());
  }

  return [...new Set(codes)];
}

async function findPermissionsByCodes(codes: string[]) {
  const permissions = await prisma.permission.findMany({
    where: { code: { in: codes } },
    select: { id: true, name: true, code: true, description: true },
    orderBy: { code: "asc" },
  });

  return permissions.length === codes.length ? permissions : null;
}

export async function GET() {
  const requestStartedAt = performance.now();
  let authMs = 0;
  let authDatabaseMs = 0;
  let rolesQueryMs = 0;
  let permissionsQueryMs = 0;
  let databaseWallMs = 0;

  const logPerformance = (status: number) => {
    console.info("[admin-roles] Performance", {
      status,
      authMs,
      authDatabaseMs,
      rolesQueryMs,
      permissionsQueryMs,
      databaseWallMs,
      totalMs: performance.now() - requestStartedAt,
    });
  };

  try {
    const authStartedAt = performance.now();
    const denied = await mainAdminApiDeniedResponse((durationMs) => {
      authDatabaseMs = durationMs;
    });
    authMs = performance.now() - authStartedAt;

    if (denied) {
      logPerformance(denied.status);
      return denied;
    }

    const databaseStartedAt = performance.now();
    let roles;
    let permissions;

    try {
      [roles, permissions] = await Promise.all([
        measureQuery(
          () =>
            prisma.role.findMany({
              select: {
                id: true,
                name: true,
                description: true,
                _count: { select: { users: true } },
                permissions: {
                  select: {
                    permission: {
                      select: {
                        id: true,
                        name: true,
                        code: true,
                        description: true,
                      },
                    },
                  },
                },
              },
              orderBy: { name: "asc" },
            }),
          (durationMs) => {
            rolesQueryMs = durationMs;
          },
        ),
        measureQuery(
          () =>
            prisma.permission.findMany({
              select: { id: true, name: true, code: true, description: true },
              orderBy: { code: "asc" },
            }),
          (durationMs) => {
            permissionsQueryMs = durationMs;
          },
        ),
      ]);
    } finally {
      databaseWallMs = performance.now() - databaseStartedAt;
    }

    const response = NextResponse.json({
      success: true,
      roles: roles.map(({ _count, permissions: assignedPermissions, ...role }) => ({
        ...role,
        protected: role.name.toUpperCase() === "ADMIN",
        assignedUserCount: _count.users,
        permissions: assignedPermissions.map(({ permission }) => permission),
      })),
      permissions,
    });

    logPerformance(200);
    return response;
  } catch (error) {
    logPerformance(500);
    console.error("GET admin roles error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to load roles and permissions." },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const denied = await mainAdminApiDeniedResponse();
  if (denied) return denied;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, message: "Invalid role data." },
      { status: 400 },
    );
  }

  if (
    !isRecord(body) ||
    typeof body.name !== "string" ||
    (body.description !== undefined && body.description !== null &&
      typeof body.description !== "string")
  ) {
    return NextResponse.json(
      { success: false, message: "A valid role name is required." },
      { status: 400 },
    );
  }

  const name = body.name.trim();
  const description =
    typeof body.description === "string" ? body.description.trim() : null;
  const permissionCodes = parsePermissionCodes(body.permissionCodes);

  if (
    !name ||
    name.length > 191 ||
    name.toUpperCase() === "ADMIN" ||
    (description !== null && description.length > 500) ||
    !permissionCodes
  ) {
    return NextResponse.json(
      {
        success: false,
        message:
          "Provide a role name and a valid set of existing permissions. The system ADMIN role is protected.",
      },
      { status: 400 },
    );
  }

  try {
    const permissions = await findPermissionsByCodes(permissionCodes);
    if (!permissions) {
      return NextResponse.json(
        { success: false, message: "One or more permissions are unavailable." },
        { status: 400 },
      );
    }

    const role = await prisma.$transaction(async (transaction) => {
      const created = await transaction.role.create({
        data: { name, description },
        select: { id: true, name: true, description: true },
      });

      if (permissions.length > 0) {
        await transaction.rolePermission.createMany({
          data: permissions.map((permission) => ({
            roleId: created.id,
            permissionId: permission.id,
          })),
        });
      }

      return created;
    });

    return NextResponse.json(
      {
        success: true,
        role: { ...role, permissions },
      },
      { status: 201 },
    );
  } catch (error) {
    if (hasPrismaCode(error, "P2002")) {
      return NextResponse.json(
        { success: false, message: "A role with this name already exists." },
        { status: 409 },
      );
    }

    console.error("POST admin role error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to create the role." },
      { status: 500 },
    );
  }
}
