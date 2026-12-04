import { randomBytes } from "node:crypto";
import { hash } from "bcryptjs";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { mainAdminApiDeniedResponse } from "@/lib/main-admin-api";

export const runtime = "nodejs";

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

export async function GET() {
  const denied = await mainAdminApiDeniedResponse();
  if (denied) return denied;

  try {
    const accounts = await prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        status: true,
        mainAdminSlot: true,
        roles: {
          select: {
            role: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
      },
      orderBy: [{ name: "asc" }, { email: "asc" }],
    });

    return NextResponse.json({
      success: true,
      accounts: accounts.map(({ mainAdminSlot, ...account }) => ({
        ...account,
        isMainAdmin: mainAdminSlot === 1,
      })),
    });
  } catch (error) {
    console.error("GET admin accounts error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to load dashboard accounts." },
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
      { success: false, message: "Invalid account data." },
      { status: 400 },
    );
  }

  if (
    !isRecord(body) ||
    typeof body.name !== "string" ||
    typeof body.email !== "string" ||
    typeof body.roleId !== "string"
  ) {
    return NextResponse.json(
      { success: false, message: "Name, email and a role are required." },
      { status: 400 },
    );
  }

  const name = body.name.trim();
  const email = body.email.trim().toLowerCase();
  const roleId = body.roleId.trim();

  if (
    !name ||
    name.length > 191 ||
    !email ||
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    !roleId
  ) {
    return NextResponse.json(
      { success: false, message: "Please provide valid account details." },
      { status: 400 },
    );
  }

  try {
    const role = await prisma.role.findUnique({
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

    const temporaryPassword = randomBytes(24).toString("base64url");
    const passwordHash = await hash(temporaryPassword, 12);

    const account = await prisma.$transaction(async (transaction) => {
      const created = await transaction.user.create({
        data: {
          name,
          email,
          passwordHash,
          status: "ACTIVE",
        },
        select: { id: true, name: true, email: true, status: true },
      });

      await transaction.userRole.create({
        data: { userId: created.id, roleId: role.id },
      });

      return created;
    });

    return NextResponse.json(
      {
        success: true,
        account: { ...account, role: { id: role.id, name: role.name } },
        temporaryPassword,
      },
      { status: 201 },
    );
  } catch (error) {
    if (hasPrismaCode(error, "P2002")) {
      return NextResponse.json(
        { success: false, message: "An account with this email already exists." },
        { status: 409 },
      );
    }

    console.error("POST admin account error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to create the account." },
      { status: 500 },
    );
  }
}
