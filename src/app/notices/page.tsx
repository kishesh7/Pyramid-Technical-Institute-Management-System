"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const categories = [
  ["ALL", "All categories"],
  ["GENERAL", "General"],
  ["ADMISSION", "Admission"],
  ["TRAINING", "Training"],
  ["EXAMINATION", "Examination"],
  ["EVENTS", "Events"],
] as const;

type NoticeItem = {
  id: string;
  title: string;
  slug: string;
  description: string;
  category: string;
  pinned: boolean;
  publishedAt: string;
};

type NoticeResult = {
  success: boolean;
  notices: NoticeItem[];
  pagination: { page: number; total: number; totalPages: number };
  message?: string;
};

export default function NoticesPage() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("ALL");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<NoticeResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({
      search,
      category,
      page: String(page),
      pageSize: "9",
    });
    setLoading(true);
    setError("");
    fetch(`/api/notices?${params}`, { signal: controller.signal, cache: "no-store" })
      .then(async (response) => {
        const result = (await response.json()) as NoticeResult;
        if (!response.ok || !result.success) {
          throw new Error(result.message || "Unable to load notices.");
        }
        setData(result);
      })
      .catch((fetchError: unknown) => {
        if (fetchError instanceof DOMException && fetchError.name === "AbortError") return;
        setError(fetchError instanceof Error ? fetchError.message : "Unable to load notices.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [search, category, page]);

  function updateSearch(value: string) {
    setSearch(value);
    setPage(1);
  }

  function updateCategory(value: string) {
    setCategory(value);
    setPage(1);
  }

  return (
    <main className="min-h-screen bg-slate-50 font-sofia">
      <header className="bg-linear-to-br from-sky-900 via-sky-800 to-teal-800 px-5 py-16 text-white sm:py-20">
        <div className="mx-auto max-w-6xl">
          <Link className="text-sm font-semibold text-sky-100 hover:text-white" href="/">← Back to home</Link>
          <p className="mt-8 text-xs font-bold uppercase tracking-[0.2em] text-teal-200">Pyramid Technical Institute</p>
          <h1 className="mt-3 text-4xl font-bold sm:text-5xl">Notices &amp; announcements</h1>
          <p className="mt-4 max-w-2xl leading-7 text-sky-100/85">Official updates, opportunities, and important information from our institute.</p>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-5 py-10 sm:py-14" aria-label="Notice board">
        <div className="mb-8 grid gap-3 rounded-2xl border border-sky-100 bg-white p-4 shadow-sm sm:grid-cols-[1fr_240px]">
          <label className="text-sm font-semibold text-slate-700">
            Search notices
            <input
              className="mt-1.5 w-full rounded-xl border border-slate-200 px-4 py-3 font-normal outline-none transition focus:border-sky-500 focus:ring-4 focus:ring-sky-100"
              onChange={(event) => updateSearch(event.target.value)}
              placeholder="Search title or description"
              type="search"
              value={search}
            />
          </label>
          <label className="text-sm font-semibold text-slate-700">
            Category
            <select
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 outline-none focus:border-sky-500 focus:ring-4 focus:ring-sky-100"
              onChange={(event) => updateCategory(event.target.value)}
              value={category}
            >
              {categories.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
        </div>

        {loading && <p className="rounded-2xl bg-white p-8 text-center text-slate-500">Loading notices...</p>}
        {!loading && error && <p className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center text-rose-700" role="alert">{error}</p>}
        {!loading && !error && data?.notices.length === 0 && (
          <p className="rounded-2xl border border-dashed border-sky-200 bg-white p-10 text-center text-slate-500">
            No published notices match your search.
          </p>
        )}
        {!loading && !error && data && data.notices.length > 0 && (
          <>
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {data.notices.map((notice) => (
                <article className="flex flex-col rounded-2xl border border-sky-100 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-lg" key={notice.id}>
                  <div className="flex items-center justify-between gap-3">
                    <span className="rounded-full bg-sky-50 px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-sky-800">
                      {notice.category.toLowerCase()}
                    </span>
                    {notice.pinned && <span className="text-xs font-semibold text-amber-700">★ Important</span>}
                  </div>
                  <h2 className="mt-4 line-clamp-2 text-xl font-bold text-slate-900">{notice.title}</h2>
                  <p className="mt-3 line-clamp-4 flex-1 whitespace-pre-line text-sm leading-6 text-slate-600">{notice.description}</p>
                  <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
                    <time className="text-xs text-slate-500" dateTime={notice.publishedAt}>{new Date(notice.publishedAt).toLocaleDateString()}</time>
                    <Link className="text-sm font-bold text-sky-800 hover:text-sky-950" href={`/notices/${encodeURIComponent(notice.slug)}`}>View details →</Link>
                  </div>
                </article>
              ))}
            </div>
            <nav className="mt-9 flex flex-wrap items-center justify-center gap-3" aria-label="Notice pagination">
              <button
                className="rounded-lg border border-sky-200 bg-white px-4 py-2 text-sm font-semibold text-sky-800 disabled:cursor-not-allowed disabled:opacity-40"
                disabled={page <= 1 || loading}
                onClick={() => setPage((current) => current - 1)}
                type="button"
              >
                Previous
              </button>
              <span className="text-sm text-slate-600">Page {data.pagination.page} of {Math.max(1, data.pagination.totalPages)} · {data.pagination.total} notices</span>
              <button
                className="rounded-lg border border-sky-200 bg-white px-4 py-2 text-sm font-semibold text-sky-800 disabled:cursor-not-allowed disabled:opacity-40"
                disabled={page >= data.pagination.totalPages || loading}
                onClick={() => setPage((current) => current + 1)}
                type="button"
              >
                Next
              </button>
            </nav>
          </>
        )}
      </section>
    </main>
  );
}
