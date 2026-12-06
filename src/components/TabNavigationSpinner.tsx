"use client";

import { useCallback, useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { tabNavigationStartEvent } from "@/lib/tab-navigation";

const spinnerFrameCount = 12;

function getSpinnerIcon(frame: number) {
  const rotation = (frame % spinnerFrameCount) * 30;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><circle cx="16" cy="16" r="11" fill="none" stroke="#dbeafe" stroke-width="4"/><path d="M16 5a11 11 0 0 1 11 11" fill="none" stroke="#075985" stroke-linecap="round" stroke-width="4" transform="rotate(${rotation} 16 16)"/></svg>`;

  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

export default function TabNavigationSpinner() {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const locationRef = useRef(`${pathname}?${search}`);
  const frameRef = useRef(0);
  const intervalRef = useRef<number | null>(null);
  const timeoutRef = useRef<number | null>(null);
  const originalIconRef = useRef<string | null>(null);

  const complete = useCallback(() => {
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }

    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }

    const icon = document.getElementById("pti-favicon") as HTMLLinkElement | null;
    if (icon && originalIconRef.current) {
      icon.href = originalIconRef.current;
    }
    originalIconRef.current = null;
  }, []);

  const start = useCallback(() => {
    const icon = document.getElementById("pti-favicon") as HTMLLinkElement | null;
    if (!icon) return;

    if (intervalRef.current === null) {
      originalIconRef.current = icon.href;
    } else {
      window.clearInterval(intervalRef.current);
    }

    const updateIcon = () => {
      icon.href = getSpinnerIcon(frameRef.current);
      frameRef.current += 1;
    };

    updateIcon();
    intervalRef.current = window.setInterval(updateIcon, 100);

    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
    }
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

    const handlePopState = () => {
      const location = `${window.location.pathname}?${window.location.search}`;
      if (location !== locationRef.current) {
        start();
      }
    };

    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) complete();
    };

    document.addEventListener("click", handleClick, true);
    document.addEventListener("submit", handleSubmit);
    window.addEventListener("popstate", handlePopState);
    window.addEventListener("beforeunload", start);
    window.addEventListener("pageshow", handlePageShow);
    window.addEventListener(tabNavigationStartEvent, start);

    return () => {
      document.removeEventListener("click", handleClick, true);
      document.removeEventListener("submit", handleSubmit);
      window.removeEventListener("popstate", handlePopState);
      window.removeEventListener("beforeunload", start);
      window.removeEventListener("pageshow", handlePageShow);
      window.removeEventListener(tabNavigationStartEvent, start);
      complete();
    };
  }, [complete, start]);

  useEffect(() => {
    locationRef.current = `${pathname}?${search}`;
    complete();
  }, [complete, pathname, search]);

  return null;
}
