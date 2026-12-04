import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateCertificatePdf } from "@/lib/certificate-pdf";
import { checkPermission } from "@/lib/permissions";

export const runtime = "nodejs";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const access = await checkPermission("certificates.view");

    if (!access.authorized) {
      return NextResponse.json(
        {
          success: false,
          message:
            access.status === 401
              ? "Unauthorized. Please sign in."
              : "You do not have permission to view certificates.",
        },
        { status: access.status }
      );
    }

    const { id } = await params;
    const certificate = await prisma.certificate.findUnique({
      where: { id },
      include: {
        enrollment: {
          select: { passportPhotoUrl: true },
        },
      },
    });

    if (!certificate) {
      return NextResponse.json(
        { success: false, message: "Certificate not found." },
        { status: 404 }
      );
    }

    if (certificate.status !== "VALID") {
      return NextResponse.json(
        {
          success: false,
          message: "Revoked certificates cannot be downloaded.",
        },
        { status: 410 }
      );
    }

    if (!certificate.enrollment.passportPhotoUrl) {
      return NextResponse.json(
        {
          success: false,
          message: "A valid passport photo is required to generate this certificate.",
        },
        { status: 422 }
      );
    }

    const verificationUrl = new URL(
      `/verify/${encodeURIComponent(certificate.verificationId)}`,
      request.url
    ).toString();
    const pdf = await generateCertificatePdf(
      {
        certificateNo: certificate.certificateNo,
        studentName: certificate.studentName,
        programName: certificate.programName,
        completionDate: certificate.completionDate,
        issueDate: certificate.issueDate,
        passportPhotoUrl: certificate.enrollment.passportPhotoUrl,
      },
      verificationUrl
    );
    const filename = `${certificate.certificateNo.replace(
      /[^a-zA-Z0-9._-]/g,
      "_"
    )}.pdf`;

    return new Response(pdf, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("GET certificate PDF error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to generate the certificate PDF." },
      { status: 500 }
    );
  }
}
