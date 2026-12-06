import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { mainAdminApiDeniedResponse } from "@/lib/main-admin-api";

export const runtime = "nodejs";

type RouteContext = {
  params: Promise<{ id: string }>;
};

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

export async function PATCH(request: Request, { params }: RouteContext) {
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

  if (!isRecord(body)) {
    return NextResponse.json(
      { success: false, message: "Invalid role data." },
      { status: 400 },
    );
  }

  const hasName = Object.prototype.hasOwnProperty.call(body, "name");
  const hasDescription = Object.prototype.hasOwnProperty.call(body, "description");
  const hasPermissions = Object.prototype.hasOwnProperty.call(
    body,
    "permissionCodes",
  );
  const name = typeof body.name === "string" ? body.name.trim() : undefined;
  const description =
    typeof body.description === "string" ? body.description.trim() : body.description;
  const permissionCodes = hasPermissions
    ? parsePermissionCodes(body.permissionCodes)
    : undefined;
  const validDescription =
    description === null
      ? null
      : typeof description === "string"
        ? description.trim()
        : undefined;

  if (
    (!hasName && !hasDescription && !hasPermissions) ||
    (hasName && (!name || name.length > 191 || name.toUpperCase() === "ADMIN")) ||
    (hasDescription &&
      description !== null &&
      (typeof description !== "string" || description.length > 500)) ||
    (hasPermissions && permissionCodes === null)
  ) {
    return NextResponse.json(
      {
        success: false,
        message: "Provide valid role changes. The system ADMIN role is protected.",
      },
      { status: 400 },
    );
  }

  try {
    const { id } = await params;
    const existing = await prisma.role.findUnique({
      where: { id },
      select: { id: true, name: true },
    });

    if (!existing) {
      return NextResponse.json(
        { success: false, message: "Role not found." },
        { status: 404 },
      );
    }

    if (existing.name.toUpperCase() === "ADMIN") {
      return NextResponse.json(
        { success: false, message: "The system ADMIN role is protected." },
        { status: 403 },
      );
    }

    const permissions = hasPermissions
      ? await prisma.permission.findMany({
          where: { code: { in: permissionCodes ?? [] } },
          select: { id: true, name: true, code: true, description: true },
          orderBy: { code: "asc" },
        })
      : undefined;

    if (
      hasPermissions &&
      permissions?.length !== permissionCodes?.length
    ) {
      return NextResponse.json(
        { success: false, message: "One or more permissions are unavailable." },
        { status: 400 },
      );
    }

    const role = await prisma.$transaction(async (transaction) => {
      if (hasPermissions && permissions) {
        await transaction.rolePermission.deleteMany({ where: { roleId: id } });
        if (permissions.length > 0) {
          await transaction.rolePermission.createMany({
            data: permissions.map((permission) => ({
              roleId: id,
              permissionId: permission.id,
            })),
          });
        }
      }

      const updated = await transaction.role.update({
        where: { id },
        data: {
          ...(name !== undefined ? { name } : {}),
          ...(hasDescription
                ? { description: validDescription }
            : {}),
        },
        select: {
          id: true,
          name: true,
          description: true,
          permissions: {
            select: {
              permission: {
                select: { id: true, name: true, code: true, description: true },
              },
            },
          },
        },
      });

      return updated;
    });

    return NextResponse.json({
      success: true,
      role: {
        id: role.id,
        name: role.name,
        description: role.description,
        permissions: role.permissions.map(({ permission }) => permission),
      },
    });
  } catch (error) {
    if (hasPrismaCode(error, "P2002")) {
      return NextResponse.json(
        { success: false, message: "A role with this name already exists." },
        { status: 409 },
      );
    }

    console.error("PATCH admin role error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to update the role." },
      { status: 500 },
    );
  }
}
