"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type TickerNotice = {
  id: string;
  title: string;
  slug: string;
  publishedAt: string;
};

export default function LatestNoticeTicker({
  onVisibilityChange,
}: {
  onVisibilityChange: (visible: boolean) => void;
}) {
  const [notices, setNotices] = useState<TickerNotice[]>([]);

  useEffect(() => {
    let active = true;

    async function loadNotices() {
      try {
        const response = await fetch("/api/notices?page=1&pageSize=20", {
          cache: "no-store",
        });
        const result = (await response.json()) as {
          success?: boolean;
          notices?: TickerNotice[];
          message?: string;
        };

        if (!response.ok || !result.success || !Array.isArray(result.notices)) {
          throw new Error(result.message || "Unable to load notices.");
        }

        if (active) {
          setNotices(result.notices);
          onVisibilityChange(result.notices.length > 0);
        }
      } catch (error) {
        console.error("Unable to load latest notices:", error);
        if (active) onVisibilityChange(false);
      }
    }

    void loadNotices();
    return () => {
      active = false;
    };
  }, [onVisibilityChange]);

  if (notices.length === 0) return null;

  return (
    <div className="flex h-9 items-center gap-3 bg-linear-to-r from-sky-950 via-sky-900 to-teal-900 px-3 font-sofia text-white sm:px-5">
      <span className="inline-flex shrink-0 items-center rounded-md bg-red-600 px-2.5 py-1 text-[12px] font-bold uppercase tracking-[0.12em] text-white shadow-sm sm:text-[10px]">
        Latest notice
      </span>
      <div
        className="notice-marquee min-w-0 flex-1 overflow-hidden"
        aria-label="Published notices ticker"
        role="region"
      >
        <div className="notice-marquee-track flex w-max items-center" aria-live="off">
          {[0, 1].map((copy) => (
            <div
              aria-hidden={copy === 1}
              className="flex shrink-0 items-center gap-8 pr-8"
              key={copy}
            >
              {notices.map((notice) => (
                <span className="inline-flex items-center gap-2 whitespace-nowrap text-xs font-medium text-white/95" key={`${copy}-${notice.id}`}>
                  <span>{notice.title}</span>
                  <time className="text-[10px] text-sky-200/75" dateTime={notice.publishedAt}>
                    {new Date(notice.publishedAt).toLocaleDateString()}
                  </time>
                  <span aria-hidden="true" className="text-teal-300">•</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
      <Link
        className="shrink-0 rounded-md border border-white/25 px-2.5 py-1 text-[10px] font-thin text-white transition-colors hover:border-white/50 hover:bg-white/10 sm:px-3 sm:text-xs"
        href="/notices"
      >
        View All
      </Link>
    </div>
  );
}
