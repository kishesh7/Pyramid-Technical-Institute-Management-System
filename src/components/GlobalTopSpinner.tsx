"use client";

import { useCallback, useEffect, useRef } from "react";
import type { Ref } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { globalNavigationProgressStartEvent } from "@/lib/navigation-progress";

const spokeColors = [
  "#111111",
  "#171717",
  "#202020",
  "#292929",
  "#353535",
  "#414141",
  "#4d4d4d",
  "#5b5b5b",
  "#696969",
  "#777777",
  "#858585",
  "#929292",
  "#a0a0a0",
  "#adadad",
  "#bababa",
  "#c6c6c6",
];

export function GlobalTopSpinnerVisual({
  state,
  spinnerRef,
}: {
  state: "loading" | "finishing" | "hidden";
  spinnerRef?: Ref<HTMLDivElement>;
}) {
  return (
    <div
      ref={spinnerRef}
      className="global-navigation-spinner"
      data-state={state}
      aria-hidden="true"
    >
      <span className="global-navigation-spinner__wheel">
        {spokeColors.map((color, index) => (
          <span
            key={index}
            className="global-navigation-spinner__spoke"
            style={{
              backgroundColor: color,
              transform: `rotate(${index * 22.5}deg)`,
            }}
          />
        ))}
      </span>
    </div>
  );
}

export default function GlobalTopSpinner() {
  const spinnerRef = useRef<HTMLDivElement>(null);
  const timeoutRef = useRef<number | null>(null);
  const pathname = usePathname();
  const search = useSearchParams().toString();

  const complete = useCallback(() => {
    const spinner = spinnerRef.current;
    if (!spinner || spinner.dataset.state === "hidden") return;

    spinner.dataset.state = "finishing";
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
    }

    timeoutRef.current = window.setTimeout(() => {
      if (spinnerRef.current) {
        spinnerRef.current.dataset.state = "hidden";
      }
      timeoutRef.current = null;
    }, 260);
  }, []);

  const start = useCallback(() => {
    const spinner = spinnerRef.current;
    if (!spinner) return;

    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
    }

    spinner.dataset.state = "loading";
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

  return <GlobalTopSpinnerVisual state="loading" spinnerRef={spinnerRef} />;
}
