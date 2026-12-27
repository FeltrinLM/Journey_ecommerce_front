"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Menu, ShoppingCart, X } from "lucide-react";
import type { Dictionary } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n";
import { ThemeToggle } from "@/components/theme-toggle";
import { JourneyLogo } from "@/components/journey-logo";
import styles from "@/styles/storefront.module.css";

type Props = { locale: Locale; dictionary: Dictionary; cartCount: number; onOpenCart: () => void };

export function SiteHeader({ locale, dictionary, cartCount, onOpenCart }: Props) {
  const [menuOpen, setMenuOpen] = useState(false);
  const alternateLocale = locale === "pt" ? "en" : "pt";
  const navigation = [
    { label: dictionary.navigation.story, href: "#manifesto" },
    { label: dictionary.navigation.newDrop, href: "#collection" },
    { label: "Instagram", href: "https://www.instagram.com/journey_brasil/", external: true },
    { label: dictionary.navigation.contact, href: "#contact" },
    { label: dictionary.navigation.pieces, href: "#collection" },
  ];

  return (
    <header className={styles.header} data-ui="header">
      <button data-ui="menu-button" className={`${styles.utilityButton} ${styles.menuButton}`} onClick={() => setMenuOpen(!menuOpen)} aria-label={menuOpen ? dictionary.navigation.closeMenu : dictionary.navigation.openMenu} aria-expanded={menuOpen}>
        {menuOpen ? <X size={19} /> : <Menu size={19} />}
      </button>
      <nav data-ui="navigation" data-open={menuOpen} className={`${styles.navigation} ${menuOpen ? styles.navigationOpen : ""}`} aria-label={dictionary.navigation.ariaLabel}>
        {navigation.map((item) => <a href={item.href} key={item.label} target={"external" in item ? "_blank" : undefined} rel={"external" in item ? "noreferrer" : undefined} onClick={() => setMenuOpen(false)}>{item.label}</a>)}
      </nav>
      <Link className={styles.wordmark} data-ui="header-logo" href={`/${locale}`} aria-label="Journey Studio home"><JourneyLogo /></Link>
      <div className={styles.headerTools} data-ui="header-tools">
        <ThemeToggle labels={dictionary.theme} />
        <Link className={styles.localeButton} href={`/${alternateLocale}`} aria-label={dictionary.navigation.switchLanguage}>{dictionary.navigation.language}<ArrowUpRight size={12} /></Link>
        <button className={styles.bagButton} data-ui="bag-button" onClick={onOpenCart} aria-label={`${dictionary.navigation.cart}, ${cartCount}`}>
          <span>{dictionary.navigation.cart}</span><ShoppingCart size={17} strokeWidth={1.7} /><span className={styles.bagCount}>{cartCount}</span>
        </button>
      </div>
    </header>
  );
}
