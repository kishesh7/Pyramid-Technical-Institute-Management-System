import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export default async function NoticeDetailsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const notice = await prisma.notice.findFirst({
    where: {
      slug,
      status: "PUBLISHED",
      publishedAt: { lte: new Date() },
    },
    select: {
      title: true,
      description: true,
      category: true,
      pinned: true,
      publishedAt: true,
      attachmentName: true,
    },
  });
  if (!notice) notFound();

  return (
    <main className="min-h-screen bg-slate-50 px-5 py-10 font-sofia sm:py-16">
      <article className="mx-auto max-w-3xl overflow-hidden rounded-3xl border border-sky-100 bg-white shadow-xl shadow-sky-900/5">
        <div className="bg-linear-to-r from-sky-900 to-teal-800 px-6 py-8 text-white sm:px-10 sm:py-10">
          <Link className="text-sm font-semibold text-sky-100 hover:text-white" href="/notices">← All notices</Link>
          <div className="mt-7 flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-bold uppercase tracking-wide">{notice.category.toLowerCase()}</span>
            {notice.pinned && <span className="rounded-full bg-amber-300/20 px-3 py-1 text-xs font-bold text-amber-100">★ Important</span>}
          </div>
          <h1 className="mt-4 text-3xl font-bold leading-tight sm:text-4xl">{notice.title}</h1>
          <time className="mt-4 block text-sm text-sky-100/80" dateTime={notice.publishedAt.toISOString()}>
            Published {notice.publishedAt.toLocaleDateString()}
          </time>
        </div>
        <div className="px-6 py-8 sm:px-10 sm:py-10">
          <div className="whitespace-pre-wrap break-words text-base leading-8 text-slate-700">{notice.description}</div>
          {notice.attachmentName && (
            <a
              className="mt-8 inline-flex items-center gap-3 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm font-semibold text-sky-900 hover:bg-sky-100"
              download={notice.attachmentName}
              href={`/api/notices/${encodeURIComponent(slug)}/attachment`}
              rel="noreferrer"
            >
              <span aria-hidden="true">PDF</span>
              Download {notice.attachmentName}
            </a>
          )}
        </div>
      </article>
    </main>
  );
}
