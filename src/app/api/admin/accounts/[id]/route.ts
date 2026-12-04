import { randomBytes } from "node:crypto";
import { hash } from "bcryptjs";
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

export async function PATCH(request: Request, { params }: RouteContext) {
  const denied = await mainAdminApiDeniedResponse();
  if (denied) return denied;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, message: "Invalid account data." },
      { status: 400 },
    );
  }

  if (!isRecord(body)) {
    return NextResponse.json(
      { success: false, message: "Invalid account data." },
      { status: 400 },
    );
  }

  const hasName = Object.prototype.hasOwnProperty.call(body, "name");
  const hasEmail = Object.prototype.hasOwnProperty.call(body, "email");
  const hasStatus = Object.prototype.hasOwnProperty.call(body, "status");
  const hasRoleId = Object.prototype.hasOwnProperty.call(body, "roleId");
  const resetPassword = body.resetPassword === true;

  if (!hasName && !hasEmail && !hasStatus && !hasRoleId && !resetPassword) {
    return NextResponse.json(
      { success: false, message: "Nothing to update." },
      { status: 400 },
    );
  }

  const name =
    typeof body.name === "string" ? body.name.trim() : undefined;
  const email =
    typeof body.email === "string"
      ? body.email.trim().toLowerCase()
      : undefined;
  const status = body.status;
  const validStatus =
    status === "ACTIVE" || status === "INACTIVE" ? status : undefined;
  const roleId = typeof body.roleId === "string" ? body.roleId.trim() : "";

  if (
    (hasName && (!name || name.length > 191)) ||
    (hasEmail &&
      (!email ||
        email.length > 254 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) ||
    (hasStatus && status !== "ACTIVE" && status !== "INACTIVE") ||
    (hasRoleId && !roleId) ||
    (body.resetPassword !== undefined &&
      typeof body.resetPassword !== "boolean")
  ) {
    return NextResponse.json(
      { success: false, message: "Please provide valid account changes." },
      { status: 400 },
    );
  }

  try {
    const { id } = await params;
    const existing = await prisma.user.findUnique({
      where: { id },
      select: { id: true, mainAdminSlot: true },
    });

    if (!existing) {
      return NextResponse.json(
        { success: false, message: "Account not found." },
        { status: 404 },
      );
    }

    if (existing.mainAdminSlot === 1) {
      return NextResponse.json(
        { success: false, message: "The Main Admin account is protected." },
        { status: 403 },
      );
    }

    let role: { id: string; name: string } | null = null;
    if (hasRoleId) {
      role = await prisma.role.findUnique({
        where: { id: roleId },
        select: { id: true, name: true },
      });

      if (!role || role.name.toUpperCase() === "ADMIN") {
        return NextResponse.json(
          {
            success: false,
            message: "Choose an existing, assignable custom role.",
          },
          { status: 400 },
        );
      }
    }

    const temporaryPassword = resetPassword
      ? randomBytes(24).toString("base64url")
      : undefined;
    const passwordHash = temporaryPassword
      ? await hash(temporaryPassword, 12)
      : undefined;

    const account = await prisma.$transaction(async (transaction) => {
      if (role) {
        await transaction.userRole.deleteMany({ where: { userId: id } });
        await transaction.userRole.create({
          data: { userId: id, roleId: role.id },
        });
      }

      return transaction.user.update({
        where: { id },
        data: {
          ...(name !== undefined ? { name } : {}),
          ...(email !== undefined ? { email } : {}),
          ...(hasStatus ? { status: validStatus } : {}),
          ...(passwordHash ? { passwordHash } : {}),
        },
        select: {
          id: true,
          name: true,
          email: true,
          status: true,
          roles: {
            select: {
              role: { select: { id: true, name: true } },
            },
          },
        },
      });
    });

    return NextResponse.json({
      success: true,
      account,
      ...(temporaryPassword ? { temporaryPassword } : {}),
    });
  } catch (error) {
    if (hasPrismaCode(error, "P2002")) {
      return NextResponse.json(
        { success: false, message: "An account with this email already exists." },
        { status: 409 },
      );
    }

    console.error("PATCH admin account error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to update the account." },
      { status: 500 },
    );
  }
}
