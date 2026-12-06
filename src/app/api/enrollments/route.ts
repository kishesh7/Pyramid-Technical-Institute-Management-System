
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { checkPermission, type PermissionCheckTiming } from "@/lib/permissions";
export const runtime = "nodejs";

type PerformanceMetrics = Record<string, number>;

async function measure<T>(
  metrics: PerformanceMetrics,
  name: string,
  operation: () => Promise<T>,
): Promise<T> {
  const startedAt = performance.now();

  try {
    return await operation();
  } finally {
    metrics[name] = performance.now() - startedAt;
  }
}

// GET: Retrieve enrollment applications (Admin only)
export async function GET(request: NextRequest) {
  const requestStartedAt = performance.now();
  const metrics: PerformanceMetrics = {};

  const respond = (
    body: unknown,
    status = 200,
  ): NextResponse => {
    const response = NextResponse.json(body, { status });
    const totalMs = performance.now() - requestStartedAt;
    const measured = { ...metrics, total: totalMs };

    response.headers.set(
      "Server-Timing",
      Object.entries(measured)
        .map(([name, durationMs]) => `${name};dur=${durationMs.toFixed(2)}`)
        .join(", "),
    );
    console.info("[enrollments] Performance", {
      event: "api.performance",
      route: "GET /api/enrollments",
      status,
      ...measured,
    });

    return response;
  };

  try {
    const permissionTiming: PermissionCheckTiming = {
      onSessionVerification: (durationMs) => {
        metrics.session = durationMs;
      },
      onAuthentication: (durationMs) => {
        metrics.authentication = durationMs;
      },
      onDatabaseQuery: (durationMs) => {
        metrics.authenticationQuery = durationMs;
      },
      onPermissionVerification: (durationMs) => {
        metrics.permission = durationMs;
      },
    };
    const access = await checkPermission("enrollments.view", permissionTiming);

    if (!access.authorized) {
      return respond(
        {
          success: false,
          message:
            access.status === 401
              ? "Unauthorized. Please sign in."
              : "You do not have permission to view enrollments.",
        },
        access.status,
      );
    }

    const searchParams = request.nextUrl.searchParams;

    const search = searchParams.get("search")?.trim() || "";
    const status = searchParams.get("status") || "ALL";

    const page = Math.max(
      1,
      Number(searchParams.get("page")) || 1
    );

    const limit = 20;
    const skip = (page - 1) * limit;

  const validStatuses = [
  "ALL",
  "PENDING",
  "CONTACTED",
  "APPROVED",
  "REJECTED",
  "COMPLETED",
];

    if (!validStatuses.includes(status)) {
      return respond(
        { success: false, message: "Invalid enrollment status." },
        400,
      );
    }

    const where = {
      ...(status !== "ALL"
        ? { status: status as
            | "PENDING"
            | "CONTACTED"
            | "APPROVED"
            | "REJECTED"
            | "COMPLETED"}
        : {}),

      ...(search
        ? {
            OR: [
              { fullName: { contains: search } },
              { phone: { contains: search } },
              { email: { contains: search } },
              { program: { name: { contains: search } } },
            ],
          }
        : {}),
    };

    if (searchParams.get("view") === "dashboard") {
      const databaseStartedAt = performance.now();
      let applications;
      let pending;

      try {
        [applications, pending] = await Promise.all([
          measure(metrics, "data", () =>
            prisma.enrollmentApplication.findMany({
              where,
              select: {
                id: true,
                fullName: true,
                phone: true,
                email: true,
                status: true,
                createdAt: true,
                program: {
                  select: {
                    id: true,
                    name: true,
                  },
                },
              },
              orderBy: { createdAt: "desc" },
              take: 5,
            }),
          ),
          measure(metrics, "summaryCount", () =>
            prisma.enrollmentApplication.count({
              where: { status: "PENDING" },
            }),
          ),
        ]);
      } finally {
        metrics.database = performance.now() - databaseStartedAt;
      }

      return respond({
        success: true,
        applications,
        summary: { pending },
      });
    }

    const databaseStartedAt = performance.now();
    let applications;
    let total;
    let counts;

    try {
      [applications, total, counts] = await Promise.all([
        measure(metrics, "data", () =>
          prisma.enrollmentApplication.findMany({
            where,
            select: {
              id: true,
              fullName: true,
              age: true,
              phone: true,
              email: true,
              programId: true,
              educationLevel: true,
              gender: true,
              address: true,
              motivation: true,
              status: true,
              adminNotes: true,
              reviewedAt: true,
              createdAt: true,
              updatedAt: true,
              program: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
            orderBy: { createdAt: "desc" },
            skip,
            take: limit,
          }),
        ),
        measure(metrics, "count", () =>
          prisma.enrollmentApplication.count({ where }),
        ),
        measure(metrics, "summaryCount", () =>
          prisma.enrollmentApplication.groupBy({
            by: ["status"],
            _count: { _all: true },
          }),
        ),
      ]);
    } finally {
      metrics.database = performance.now() - databaseStartedAt;
    }

    const summary = {
      total: counts.reduce((sum, item) => sum + item._count._all, 0),
      pending: counts.find((item) => item.status === "PENDING")?._count._all ?? 0,
      contacted: counts.find((item) => item.status === "CONTACTED")?._count._all ?? 0,
      approved: counts.find((item) => item.status === "APPROVED")?._count._all ?? 0,
      rejected: counts.find((item) => item.status === "REJECTED")?._count._all ?? 0,
      completed: counts.find((item) => item.status === "COMPLETED")?._count._all ?? 0,
    };

    return respond({
      success: true,
      applications,
      summary,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("GET enrollments error:", error);

    return respond(
      { success: false, message: "Unable to retrieve applications." },
      500,
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.formData();

    const fullName = String(body.get("name") ?? "").trim();
    const phone = String(body.get("phone") ?? "").trim();
    const email = String(body.get("email") ?? "").trim();
    const address = String(body.get("address") ?? "").trim();
    const motivation = String(body.get("motivation") ?? "").trim();
    const educationLevel = String(body.get("education") ?? "").trim();
    const gender = String(body.get("gender") ?? "").trim();
    const programId = String(body.get("program") ?? "").trim();
    const age = Number(body.get("age"));
    const citizenship = body.get("citizenship");
    const passportPhoto = body.get("passportPhoto");

    if (
      !fullName ||
      !phone ||
      !address ||
      !programId ||
      !(citizenship instanceof File) ||
      citizenship.size === 0 ||
      !(passportPhoto instanceof File) ||
      passportPhoto.size === 0 ||
      !Number.isInteger(age) ||
      age < 1 ||
      age > 120
    ) {
      return NextResponse.json(
        { success: false, message: "Please provide all required information." },
        { status: 400 }
      );
    }

    if (
      fullName.length > 150 ||
      phone.length > 30 ||
      address.length > 1000 ||
      motivation.length > 3000
    ) {
      return NextResponse.json(
        { success: false, message: "Some submitted fields are too long." },
        { status: 400 }
      );
    }

    if (
      email &&
      (email.length > 254 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    ) {
      return NextResponse.json(
        { success: false, message: "Please provide a valid email address." },
        { status: 400 }
      );
    }

    const allowedCitizenshipTypes = ["image/jpeg", "image/png", "application/pdf"];
    if (
      citizenship instanceof File &&
      (!allowedCitizenshipTypes.includes(citizenship.type) ||
        citizenship.size > 5 * 1024 * 1024)
    ) {
      return NextResponse.json(
        { success: false, message: "Citizenship must be a JPG, PNG or PDF up to 5 MB." },
        { status: 400 }
      );
    }

    if (
      passportPhoto instanceof File &&
      (!["image/jpeg", "image/png"].includes(passportPhoto.type) ||
        passportPhoto.size > 5 * 1024 * 1024)
    ) {
      return NextResponse.json(
        { success: false, message: "Passport-size photo must be a JPG or PNG up to 5 MB." },
        { status: 400 }
      );
    }

    const program = await prisma.program.findFirst({
      where: {
        id: programId,
        status: "ACTIVE",
        trainingStatus: { in: ["UPCOMING", "ONGOING"] },
        project: {
          status: { in: ["PLANNING", "ACTIVE", "COMPLETED"] },
        },
      },
      select: { id: true },
    });

    if (!program) {
      return NextResponse.json(
        { success: false, message: "The selected program is unavailable." },
        { status: 400 }
      );
    }

    const citizenshipBuffer = citizenship instanceof File
      ? Buffer.from(await citizenship.arrayBuffer())
      : null;
    const citizenshipUrl = citizenshipBuffer
      ? `data:${citizenship.type};base64,${citizenshipBuffer.toString("base64")}`
      : null;
    const passportPhotoBuffer = passportPhoto instanceof File
      ? Buffer.from(await passportPhoto.arrayBuffer())
      : null;
    const passportPhotoUrl = passportPhotoBuffer
      ? `data:${passportPhoto.type};base64,${passportPhotoBuffer.toString("base64")}`
      : null;
    const application = await prisma.enrollmentApplication.create({
      data: {
        fullName,
        age,
        phone,
        email: email || null,
        address,
        motivation: motivation || null,
        educationLevel: educationLevel || null,
        gender: gender || null,
        programId,
        citizenshipUrl,
        passportPhotoUrl,
      },
      select: {
        id: true,
        status: true,
        createdAt: true,
      },
    });

    return NextResponse.json(
      {
        success: true,
        message: "Your application has been submitted successfully.",
        application,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Enrollment submission failed:", error);

  return NextResponse.json(
    {
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Unknown enrollment error",
    },
    { status: 500 }
  );
}
}