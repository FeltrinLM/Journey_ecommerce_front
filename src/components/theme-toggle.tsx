"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import type { Dictionary } from "@/lib/i18n";
import styles from "@/styles/storefront.module.css";

type Props = { labels: Dictionary["theme"] };

function subscribe(onChange: () => void) {
  window.addEventListener("journey-theme-change", onChange);
  return () => window.removeEventListener("journey-theme-change", onChange);
}

function getThemeSnapshot() {
  return document.documentElement.dataset.theme === "dark";
}

function getServerThemeSnapshot() {
  return false;
}

export function ThemeToggle({ labels }: Props) {
  const isDark = useSyncExternalStore(subscribe, getThemeSnapshot, getServerThemeSnapshot);

  function toggleTheme() {
    const next = !isDark;
    document.documentElement.dataset.theme = next ? "dark" : "light";
    localStorage.setItem("journey-theme", next ? "dark" : "light");
    window.dispatchEvent(new Event("journey-theme-change"));
  }

  return (
    <button className={styles.utilityButton} data-ui="theme-toggle" onClick={toggleTheme} aria-label={isDark ? labels.switchToLight : labels.switchToDark} title={isDark ? labels.switchToLight : labels.switchToDark}>
      <span className={styles.themeIcon} aria-hidden="true">{isDark ? <Sun size={17} /> : <Moon size={17} />}</span>
    </button>
  );
}
