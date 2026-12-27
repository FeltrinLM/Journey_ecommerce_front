"use client";

import { useEffect } from "react";

export function ThemeInitializer() {
  useEffect(() => {
    const storedTheme = localStorage.getItem("journey-theme");
    const systemPrefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const theme = storedTheme === "dark" || (storedTheme === null && systemPrefersDark) ? "dark" : "light";
    document.documentElement.dataset.theme = theme;
    window.dispatchEvent(new Event("journey-theme-change"));
    requestAnimationFrame(() => {
      document.documentElement.dataset.themeReady = "true";
    });
  }, []);

  return null;
}
