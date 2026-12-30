import { useSyncExternalStore } from "react";

export type Theme = "light" | "dark";

/** index.html reads the same key before the first paint. */
const STORAGE_KEY = "theme";
const DARK_DEVICE = "(prefers-color-scheme: dark)";

function deviceTheme(): Theme {
  return matchMedia(DARK_DEVICE).matches ? "dark" : "light";
}

/** The attribute on the page is the only place that knows the choice. The styles read it too. */
function currentTheme(): Theme {
  const { theme } = document.documentElement.dataset;
  return theme === "light" || theme === "dark" ? theme : deviceTheme();
}

function subscribe(onChange: () => void) {
  const device = matchMedia(DARK_DEVICE);
  const choice = new MutationObserver(onChange);
  device.addEventListener("change", onChange);
  choice.observe(document.documentElement, { attributeFilter: ["data-theme"] });
  return () => {
    device.removeEventListener("change", onChange);
    choice.disconnect();
  };
}

export function useTheme(): Theme {
  return useSyncExternalStore(subscribe, currentTheme, () => "light");
}

/** A choice is kept only while it differs from the device, so the page can follow it again. */
export function chooseTheme(theme: Theme): void {
  if (theme === deviceTheme()) {
    delete document.documentElement.dataset.theme;
    localStorage.removeItem(STORAGE_KEY);
  } else {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem(STORAGE_KEY, theme);
  }
}
