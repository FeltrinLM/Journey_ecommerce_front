"use client";

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import styles from "@/styles/manifest.module.css";

export type ManifestContent = {
  eyebrow: string;
  title: string[];
  intro: string;
  pillars: { title: string; text: string }[];
  dropTitle: string;
  dropText: string;
  closing: string;
  photos: { hero: string; detail: string; street: string };
};

const TOTAL = 4;
const DURATION = 900; // duração da troca (ms); igual à do CSS

/** PLACEHOLDER: troque por <Image /> de "next/image" quando tiver as fotos reais. */
function Placeholder({ label }: { label: string }) {
  return (
    <div className={styles.placeholder} role="img" aria-label={`Placeholder: ${label}`}>
      <strong>PLACEHOLDER</strong>
      <span>{label}</span>
    </div>
  );
}

const COLUMNS = 8;
const PHOTOS_PER_COLUMN = 8;

/** Galeria de fundo do último slide. PLACEHOLDERS: troque cada quadro por uma foto real. */
function Gallery({ label }: { label: string }) {
  return (
    <div className={styles.gallery} aria-hidden="true">
      <div className={styles.wall}>
        {Array.from({ length: COLUMNS }, (_, column) => (
          <div key={column} className={styles.column}>
            <div className={styles.track} style={{ animationDuration: `${45 + (column % 3) * 12}s` }}>
              {/* A lista vem duas vezes para o carrossel repetir sem emenda. */}
              {Array.from({ length: PHOTOS_PER_COLUMN * 2 }, (_, i) => (
                <div key={i} className={styles.tile}>
                  <strong>PLACEHOLDER</strong>
                  <span>
                    {label} {column * PHOTOS_PER_COLUMN + (i % PHOTOS_PER_COLUMN) + 1}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Ordem de entrada de cada elemento dentro da tela. */
const order = (i: number) => ({ "--i": i }) as CSSProperties;

export function ManifestSlides({ content }: { content: ManifestContent }) {
  const [active, setActive] = useState(0);

  useEffect(() => {
    let lastMove = 0;
    let lastWheel = 0;
    let lastDelta = 0;
    let touchY: number | null = null;

    const go = (direction: number) => {
      const now = performance.now();
      if (now - lastMove < DURATION) return; // espera a transição terminar
      lastMove = now;
      setActive((i) => Math.min(TOTAL - 1, Math.max(0, i + direction)));
    };

    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey) return; // zoom
      event.preventDefault();
      const delta = Math.abs(event.deltaY);
      const now = performance.now();
      // A inércia do touchpad continua mandando eventos: só conta um gesto novo.
      const newGesture = now - lastWheel > 180 || delta > lastDelta * 1.5 + 4;
      lastWheel = now;
      lastDelta = delta;
      if (newGesture && delta > 4) go(Math.sign(event.deltaY));
    };

    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (target.closest("input, textarea, select, button, a")) return;
      if (["ArrowDown", "PageDown", " "].includes(event.key)) {
        event.preventDefault();
        go(1);
      }
      if (["ArrowUp", "PageUp"].includes(event.key)) {
        event.preventDefault();
        go(-1);
      }
    };

    const onTouchStart = (event: TouchEvent) => {
      touchY = event.touches[0].clientY;
    };
    const onTouchEnd = (event: TouchEvent) => {
      if (touchY === null) return;
      const distance = touchY - event.changedTouches[0].clientY;
      touchY = null;
      if (Math.abs(distance) > 50) go(Math.sign(distance));
    };

    // Trava o scroll normal só enquanto esta página está aberta.
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = "hidden";

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKey);
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchend", onTouchEnd, { passive: true });

    return () => {
      root.style.overflow = previous;
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchend", onTouchEnd);
    };
  }, []);

  const slide = (index: number, className: string, children: ReactNode) => (
    <section
      key={index}
      className={`${styles.slide} ${className}`}
      data-state={index === active ? "active" : index < active ? "before" : "after"}
      inert={index !== active}
    >
      {children}
    </section>
  );

  return (
    <main className={styles.stage}>
      {slide(0, styles.center, <>
        <p className={styles.eyebrow} style={order(0)}>{content.eyebrow}</p>
        <h1 className={styles.title} style={order(1)}>
          {content.title.map((line) => (
            <span key={line}>{line}</span>
          ))}
        </h1>
        <p className={styles.intro} style={order(2)}>{content.intro}</p>
      </>)}

      {slide(1, styles.photo, <>
        <Placeholder label={content.photos.hero} />
        <div className={styles.pillars}>
          {content.pillars.map((pillar, i) => (
            <article key={pillar.title} style={order(i)}>
              <h2>{pillar.title}</h2>
              <p>{pillar.text}</p>
            </article>
          ))}
        </div>
      </>)}

      {slide(2, styles.drop, <>
        <Placeholder label={content.photos.detail} />
        <div style={order(1)}>
          <h2 className={styles.heading}>{content.dropTitle}</h2>
          <p>{content.dropText}</p>
        </div>
      </>)}

      {slide(3, `${styles.center} ${styles.closing}`, <>
        <Gallery label={content.photos.street} />
        <h2 className={styles.heading} style={order(0)}>{content.closing}</h2>
        <a href="https://www.instagram.com/journey_brasil/" target="_blank" rel="noreferrer" style={order(1)}>
          @journey_brasil
        </a>
      </>)}

      <div className={styles.dots}>
        {Array.from({ length: TOTAL }, (_, i) => (
          <button
            key={i}
            type="button"
            aria-label={`${i + 1} / ${TOTAL}`}
            aria-current={i === active ? "step" : undefined}
            onClick={() => setActive(i)}
          />
        ))}
      </div>
    </main>
  );
}