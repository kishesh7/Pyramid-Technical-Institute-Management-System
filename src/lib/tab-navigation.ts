const startEventName = "pti:tab-navigation-start";

export function startTabNavigationIndicator() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(startEventName));
  }
}

export { startEventName as tabNavigationStartEvent };
