const startEventName = "pti:global-navigation-start";

export function startGlobalNavigationProgress() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(startEventName));
  }
}

export { startEventName as globalNavigationProgressStartEvent };
