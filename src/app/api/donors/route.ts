import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { checkPermission } from "@/lib/permissions";

export const runtime = "nodejs";

export async function GET() {
  try {
    const access = await checkPermission("donors.view");

    if (!access.authorized) {
      return NextResponse.json(
        {
          success: false,
          message:
            access.status === 401
              ? "Unauthorized. Please sign in."
              : "You do not have permission to view donors.",
        },
        { status: access.status }
      );
    }

    const donors = await prisma.donor.findMany({
      where: { status: "ACTIVE" },
      select: {
        id: true,
        name: true,
        organizationName: true,
        status: true,
      },
      orderBy: { name: "asc" },
    });

    return NextResponse.json({ success: true, donors });
  } catch (error) {
    console.error("GET donors error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to retrieve donors." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const access = await checkPermission("donors.create");

    if (!access.authorized) {
      return NextResponse.json(
        {
          success: false,
          message:
            access.status === 401
              ? "Unauthorized. Please sign in."
              : "You do not have permission to create donors.",
        },
        { status: access.status }
      );
    }

    const body = await request.formData();
    const organizationName = String(body.get("organizationName") ?? "").trim();
    const donorName = String(body.get("donorName") ?? "").trim();
    const image = body.get("image");
    const uploadedImage =
      image instanceof File && image.size > 0 ? image : null;

    if (!organizationName || !donorName) {
      return NextResponse.json(
        { success: false, message: "Organization name and donor name are required." },
        { status: 400 }
      );
    }

    if (organizationName.length > 191 || donorName.length > 191) {
      return NextResponse.json(
        { success: false, message: "Donor names must be 191 characters or fewer." },
        { status: 400 }
      );
    }

    if (
      uploadedImage &&
      (!["image/jpeg", "image/png", "image/webp"].includes(uploadedImage.type) ||
        uploadedImage.size > 5 * 1024 * 1024)
    ) {
      return NextResponse.json(
        { success: false, message: "Donor image must be JPG, PNG or WebP and no larger than 5 MB." },
        { status: 400 }
      );
    }

    const imageUrl = uploadedImage
      ? `data:${uploadedImage.type};base64,${Buffer.from(
          await uploadedImage.arrayBuffer()
        ).toString("base64")}`
      : null;

    const donor = await prisma.donor.create({
      data: {
        name: donorName,
        organizationName,
        imageUrl,
        status: "ACTIVE",
      },
      select: {
        id: true,
        name: true,
        organizationName: true,
        status: true,
      },
    });

    return NextResponse.json({ success: true, donor }, { status: 201 });
  } catch (error) {
    console.error("POST donor error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to add donor." },
      { status: 500 }
    );
  }
}
