"use client";

import { useCallback, useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { globalNavigationProgressStartEvent } from "@/lib/navigation-progress";

export default function GlobalTopProgressBar() {
  const progressRef = useRef<HTMLDivElement>(null);
  const timeoutRef = useRef<number | null>(null);
  const pathname = usePathname();
  const search = useSearchParams().toString();

  const complete = useCallback(() => {
    const progress = progressRef.current;
    if (!progress || progress.dataset.state === "hidden") return;

    progress.dataset.state = "finishing";
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
    }

    timeoutRef.current = window.setTimeout(() => {
      if (progressRef.current) {
        progressRef.current.dataset.state = "hidden";
      }
      timeoutRef.current = null;
    }, 260);
  }, []);

  const start = useCallback(() => {
    const progress = progressRef.current;
    if (!progress) return;

    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
    }

    progress.dataset.state = "loading";
    timeoutRef.current = window.setTimeout(complete, 30_000);
  }, [complete]);

  useEffect(() => {
    const handleClick = (event: MouseEvent) => {
      if (
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      if (!(event.target instanceof Element)) return;

      const link = event.target.closest<HTMLAnchorElement>("a[href]");
      if (
        !link ||
        link.hasAttribute("download") ||
        (link.target && link.target !== "_self")
      ) {
        return;
      }

      const destination = new URL(link.href, window.location.href);
      if (
        destination.origin !== window.location.origin ||
        (destination.pathname === window.location.pathname &&
          destination.search === window.location.search)
      ) {
        return;
      }

      start();
    };

    const handleSubmit = (event: SubmitEvent) => {
      if (event.defaultPrevented) return;

      const form = event.target;
      if (!(form instanceof HTMLFormElement)) return;

      const destination = new URL(
        form.action || window.location.href,
        window.location.href,
      );
      if (destination.origin === window.location.origin) {
        start();
      }
    };

    const handleStart = () => start();

    document.addEventListener("click", handleClick, true);
    document.addEventListener("submit", handleSubmit);
    window.addEventListener("popstate", handleStart);
    window.addEventListener("beforeunload", handleStart);
    window.addEventListener(globalNavigationProgressStartEvent, handleStart);

    complete();

    return () => {
      document.removeEventListener("click", handleClick, true);
      document.removeEventListener("submit", handleSubmit);
      window.removeEventListener("popstate", handleStart);
      window.removeEventListener("beforeunload", handleStart);
      window.removeEventListener(
        globalNavigationProgressStartEvent,
        handleStart,
      );
      if (timeoutRef.current !== null) {
        window.clearTimeout(timeoutRef.current);
      }
    };
  }, [complete, start]);

  useEffect(() => {
    complete();
  }, [complete, pathname, search]);

  return (
    <div
      ref={progressRef}
      className="global-navigation-progress"
      data-state="loading"
      aria-hidden="true"
    >
      <span className="global-navigation-progress__bar" />
    </div>
  );
}
