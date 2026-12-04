import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { checkPermission } from "@/lib/permissions";

export const runtime = "nodejs";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const access = await checkPermission("enrollments.view");

    if (!access.authorized) {
      return NextResponse.json(
        {
          success: false,
          message:
            access.status === 401
              ? "Unauthorized. Please sign in."
              : "You do not have permission to view enrollment documents.",
        },
        { status: access.status }
      );
    }

    const { id } = await params;
    const documentType = new URL(request.url).searchParams.get("type");
    if (documentType !== "citizenship" && documentType !== "passportPhoto") {
      return NextResponse.json(
        { success: false, message: "Invalid document type." },
        { status: 400 }
      );
    }

    const application = await prisma.enrollmentApplication.findUnique({
      where: { id },
      select: {
        citizenshipUrl: true,
        passportPhotoUrl: true,
      },
    });

    if (!application) {
      return NextResponse.json(
        { success: false, message: "Application not found." },
        { status: 404 }
      );
    }

    const match =
      /^data:(image\/(?:jpeg|png)|application\/pdf);base64,([A-Za-z0-9+/=]+)$/.exec(
        (documentType === "citizenship"
          ? application.citizenshipUrl
          : application.passportPhotoUrl) ?? ""
      );

    if (!match) {
      return NextResponse.json(
        { success: false, message: "No valid document is available." },
        { status: 404 }
      );
    }

    const contentType = match[1];
    const extension =
      contentType === "application/pdf"
        ? "pdf"
        : contentType === "image/png"
          ? "png"
          : "jpg";

    return new Response(Buffer.from(match[2], "base64"), {
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": `inline; filename="${documentType}.${extension}"`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("GET enrollment document file error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to open the uploaded document." },
      { status: 500 }
    );
  }
}
