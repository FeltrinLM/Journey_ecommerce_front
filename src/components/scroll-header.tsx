"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";
import type { MotionValue } from "framer-motion";
import type { Dictionary, Locale } from "@/lib/i18n";
import { JourneyLogo } from "@/components/journey-logo";
import { ThemeToggle } from "@/components/theme-toggle";
import styles from "@/styles/storefront.module.css";

type Props = { locale: Locale; dictionary: Dictionary };
type HeaderLinkItem = { label: string; href: string; external?: boolean };

const MOBILE_QUERY = "(max-width: 720px)";
const TABLET_QUERY = "(min-width: 721px) and (max-width: 1020px)";

function subscribeToViewport(onChange: () => void) {
  const media = window.matchMedia(MOBILE_QUERY);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

function getMobileSnapshot() {
  return window.matchMedia(MOBILE_QUERY).matches;
}

function getServerMobileSnapshot() {
  return false;
}

function subscribeToTablet(onChange: () => void) {
  const media = window.matchMedia(TABLET_QUERY);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

function getTabletSnapshot() {
  return window.matchMedia(TABLET_QUERY).matches;
}

function getServerTabletSnapshot() {
  return false;
}

function AnimatedLink({
  item,
  index,
  side,
  progress,
  reducedMotion,
}: {
  item: HeaderLinkItem;
  index: number;
  side: "left" | "right";
  progress: MotionValue<number>;
  reducedMotion: boolean;
}) {
  const first = 0.48 + index * 0.035;
  const opacity = useTransform(progress, [first, Math.min(first + 0.32, 0.96)], [0, 1]);
  const x = useTransform(progress, [first, Math.min(first + 0.32, 0.96)], [side === "left" ? 23 : -23, 0]);
  const scale = useTransform(progress, [first, Math.min(first + 0.32, 0.96)], [0.94, 1]);
  const visibility = useTransform(opacity, (value) => value > 0.02 ? "visible" : "hidden");

  return (
    <motion.a
      className={styles.scrollNavLink}
      href={item.href}
      target={item.external ? "_blank" : undefined}
      rel={item.external ? "noreferrer" : undefined}
      tabIndex={0}
      style={{
        opacity: reducedMotion ? 1 : opacity,
        x: reducedMotion ? 0 : x,
        scale: reducedMotion ? 1 : scale,
        visibility: reducedMotion ? "visible" : visibility,
      }}
    >
      {item.label}
    </motion.a>
  );
}

export function ScrollHeader({ locale, dictionary }: Props) {
  const isMobile = useSyncExternalStore(subscribeToViewport, getMobileSnapshot, getServerMobileSnapshot);
  const isTablet = useSyncExternalStore(subscribeToTablet, getTabletSnapshot, getServerTabletSnapshot);
  const prefersReducedMotion = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const progress = scrollYProgress;

  const headerWidth = useTransform(progress, [0, 0.2, 0.48, 0.76, 1], [isMobile ? "27vw" : "14vw", isMobile ? "36vw" : "24vw", "58vw", "88vw", isMobile ? "96vw" : "94vw"]);
  const headerHeight = useTransform(progress, [0, 0.24, 0.58, 1], ["7px", "18px", isMobile ? "58px" : "72px", isMobile ? "64px" : "78px"]);
  // The shell drops in from above, overshoots its resting point, then settles slightly higher.
  const headerY = useTransform(progress, [0, 0.16, 0.36, 0.58, 0.82, 1], ["-112vh", "-100vh", "-74vh", "-44vh", "-42vh", "-44vh"]);
  const surfaceOpacity = useTransform(progress, [0.34, 0.52, 0.82, 1], [0, 0.2, 0.88, 1]);
  const logoScale = useTransform(progress, [0, 0.2, 0.42, 0.58, 1], [1, 0.78, isMobile ? 0.48 : isTablet ? 0.42 : 0.36, isMobile ? 0.25 : isTablet ? 0.19 : 0.135, isMobile ? 0.25 : isTablet ? 0.19 : 0.135]);
  const logoY = useTransform(progress, [0, 0.2, 0.42, 0.58, 0.82, 1], ["0vh", "-5vh", "-24vh", "-39.7vh", "-39vh", "-39.7vh"]);
  const headerRotation = useTransform(progress, [0, 0.2, 0.43, 0.67, 0.84, 1], [0, -1.6, 1.25, -0.7, 0.35, 0]);
  const pitch = useTransform(progress, [0, 0.24, 0.52, 0.78, 1], [0, 2, -1.25, 0.5, 0]);
  const utilityOpacity = useTransform(progress, [0.62, 0.9], [0, 1]);
  const utilityVisibility = useTransform(utilityOpacity, (value) => value > 0.02 ? "visible" : "hidden");
  const leftItems: HeaderLinkItem[] = [
    { label: dictionary.navigation.story, href: "#manifesto" },
    { label: dictionary.navigation.newDrop, href: "#collection" },
  ];
  const rightItems: HeaderLinkItem[] = [
    { label: "Instagram", href: "https://www.instagram.com/journey_brasil/", external: true },
    { label: dictionary.navigation.contact, href: "#contact" },
    { label: dictionary.navigation.pieces, href: "#collection" },
  ];
  const alternateLocale = locale === "pt" ? "en" : "pt";
  const finalScale = prefersReducedMotion ? (isMobile ? 0.25 : isTablet ? 0.19 : 0.135) : logoScale;
  const finalY = prefersReducedMotion ? "-44vh" : headerY;
  const finalWidth = prefersReducedMotion ? (isMobile ? "96vw" : "94vw") : headerWidth;
  const finalHeight = prefersReducedMotion ? (isMobile ? "64px" : "78px") : headerHeight;
  const finalSurfaceOpacity = prefersReducedMotion ? 1 : surfaceOpacity;

  return (
    <section
      className={styles.scrollScene}
      data-scroll-scene
      data-reduced-motion={prefersReducedMotion ? "true" : "false"}
      aria-label="Journey brand introduction"
    >
      <div className={styles.scrollViewport}>
        <motion.header
          className={styles.scrollHeader}
          data-animated-header
          style={{
            width: finalWidth,
            height: finalHeight,
            y: finalY,
            rotate: prefersReducedMotion ? 0 : headerRotation,
            rotateX: prefersReducedMotion ? 0 : pitch,
          }}
          aria-label={dictionary.navigation.ariaLabel}
        >
          <motion.div className={styles.headerSurface} style={{ opacity: finalSurfaceOpacity }} aria-hidden="true" />
          <motion.nav className={`${styles.scrollNav} ${styles.scrollNavLeft}`} data-ui="scroll-nav-left" aria-label={dictionary.navigation.ariaLabel}>
            {leftItems.map((item, index) => <AnimatedLink key={item.label} item={item} index={index} side="left" progress={progress} reducedMotion={Boolean(prefersReducedMotion)} />)}
          </motion.nav>
          <div className={styles.logoSlot} aria-hidden="true" />
          <motion.nav className={`${styles.scrollNav} ${styles.scrollNavRight}`} data-ui="scroll-nav-right" aria-label={dictionary.navigation.ariaLabel}>
            {rightItems.map((item, index) => <AnimatedLink key={item.label} item={item} index={index} side="right" progress={progress} reducedMotion={Boolean(prefersReducedMotion)} />)}
            <motion.span className={styles.headerUtility} data-ui="header-utility" style={{ opacity: prefersReducedMotion ? 1 : utilityOpacity, visibility: prefersReducedMotion ? "visible" : utilityVisibility }}>
              <ThemeToggle labels={dictionary.theme} />
              <Link className={styles.scrollLocale} data-ui="scroll-locale" href={`/${alternateLocale}`} aria-label={dictionary.navigation.switchLanguage}>
                {dictionary.navigation.language}
              </Link>
            </motion.span>
          </motion.nav>
          <motion.div className={styles.headerUnderline} style={{ scaleX: prefersReducedMotion ? 1 : surfaceOpacity }} aria-hidden="true" />
        </motion.header>
        <div className={styles.movingLogoAnchor}>
          <motion.div className={styles.movingLogo} data-ui="moving-logo" style={{ scale: finalScale, y: prefersReducedMotion ? "-39.7vh" : logoY, rotate: prefersReducedMotion ? 0 : headerRotation }}>
            <JourneyLogo className={styles.scrollLogo} title="Journey" />
          </motion.div>
        </div>
      </div>
    </section>
  );
}
