import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { noticeCategories } from "@/lib/notices";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search")?.trim().slice(0, 120) ?? "";
    const category = searchParams.get("category") ?? "ALL";
    const page = Math.max(1, Number.parseInt(searchParams.get("page") ?? "1", 10) || 1);
    const pageSize = Math.min(20, Math.max(1, Number.parseInt(searchParams.get("pageSize") ?? "9", 10) || 9));
    const where = {
      status: "PUBLISHED" as const,
      publishedAt: { lte: new Date() },
      ...(category !== "ALL" && (noticeCategories as readonly string[]).includes(category)
        ? { category: category as (typeof noticeCategories)[number] }
        : {}),
      ...(search
        ? { OR: [{ title: { contains: search } }, { description: { contains: search } }] }
        : {}),
    };
    const [notices, total] = await Promise.all([
      prisma.notice.findMany({
        where,
        select: {
          id: true,
          title: true,
          slug: true,
          description: true,
          category: true,
          pinned: true,
          publishedAt: true,
        },
        orderBy: { publishedAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.notice.count({ where }),
    ]);

    return NextResponse.json(
      {
        success: true,
        notices: notices.map((notice) => ({
          ...notice,
          description: notice.description.slice(0, 360),
        })),
        pagination: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) },
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("GET notices error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to load notices." },
      { status: 500 },
    );
  }
}
