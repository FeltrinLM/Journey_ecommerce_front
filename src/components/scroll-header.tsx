"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import type { Dictionary, Locale } from "@/lib/i18n";
import { JourneyLogo } from "@/components/journey-logo";
import { ThemeToggle } from "@/components/theme-toggle";
import styles from "@/styles/scroll-header.module.css";

type Props = { locale: Locale; dictionary: Dictionary };
type HeaderLinkItem = { label: string; href: string; external?: boolean };

/* ---------- Ajustes da animação ---------- */

/** Momentos da timeline, em fração do scroll total (0 a 1). */
const TIMELINE = {
  headerIn: 0.2, // header começa a surgir
  magnetStart: 0.38, // os dois começam a se atrair
  impact: 0.56, // encaixe
  liftStart: 0.58, // conjunto começa a subir
};
const TURNS_Z = 1; // voltas completas no eixo Z
const TILT_X = 38; // inclinação máxima no eixo X (graus)
const TILT_Y = -32; // inclinação máxima no eixo Y (graus)
const DEPTH_LAYERS = 12; // camadas que formam a espessura 3D
const DEPTH_STEP = 0.0045; // espessura de cada camada (fração da largura da logo)
const HEADER_TOP = 20; // distância final do topo (px)
const SMOOTHING = 7; // inércia: menor = mais "pesado"
/** Tempo mínimo (em segundos) da animação completa, por mais rápido que seja o scroll. */
const MIN_DURATION = 3.2;
/** O mesmo, rolando de volta para cima. */
const MIN_DURATION_BACK = 2.4;

/* ---------- Matemática ---------- */

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Progresso de um trecho da timeline, de 0 a 1. */
const range = (p: number, from: number, to: number) => clamp((p - from) / (to - from));
const easeOut = (t: number) => 1 - (1 - t) ** 3;
const easeInOut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const easeIn = (t: number) => t ** 3;
/** Curva bem suave, sem pico de velocidade no meio. */
const easeSine = (t: number) => -(Math.cos(Math.PI * t) - 1) / 2;

function StaticLink({ item }: { item: HeaderLinkItem }) {
  return (
    <a
      className={styles.link}
      href={item.href}
      target={item.external ? "_blank" : undefined}
      rel={item.external ? "noreferrer" : undefined}
    >
      {item.label}
    </a>
  );
}

export function ScrollHeader({ locale, dictionary }: Props) {
  const sceneRef = useRef<HTMLElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const slotRef = useRef<HTMLDivElement>(null);
  const flashRef = useRef<HTMLDivElement>(null);
  const logoRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const frontRef = useRef<HTMLDivElement>(null);
  const depthRef = useRef<HTMLDivElement>(null);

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

  useEffect(() => {
    const scene = sceneRef.current!;
    const header = headerRef.current!;
    const slot = slotRef.current!;
    const flash = flashRef.current!;
    const logo = logoRef.current!;
    const body = bodyRef.current!;
    const depth = depthRef.current!;
    const svg = frontRef.current!.querySelector("svg")!;

    // Cria a espessura 3D clonando o SVG (mantém o HTML do servidor leve).
    depth.replaceChildren(
      ...Array.from({ length: DEPTH_LAYERS }, (_, i) => {
        const layer = document.createElement("div");
        layer.className = styles.depthLayer;
        layer.style.setProperty("--i", String(i + 1));
        layer.appendChild(svg.cloneNode(true));
        return layer;
      }),
    );

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let target = 0;
    let current = 0;
    let frame = 0;
    let last = 0;

    const render = (p: number) => {
      const vw = document.documentElement.clientWidth;
      const vh = window.innerHeight;
      const width = logo.offsetWidth;
      const headerHeight = header.offsetHeight;
      // Tamanho final: cabe no espaço central do header.
      const endWidth = Math.min(slot.offsetWidth * 0.9, (headerHeight - 14) * 2.25);
      const endScale = endWidth / width;

      const { headerIn, magnetStart, impact, liftStart } = TIMELINE;
      const thrown = easeOut(range(p, 0.02, magnetStart + 0.06));
      const spin = easeInOut(range(p, 0.02, impact));
      const arrive = easeOut(range(p, headerIn, magnetStart));
      const magnet = easeIn(range(p, magnetStart, impact));
      const lift = easeSine(range(p, liftStart, 1));
      const hit = range(p, impact, impact + 0.12); // tremor do impacto

      // Ponto de encontro e posições de espera antes do ímã.
      const meetY = vh * 0.42;
      const gap = Math.min(120, vh * 0.16);
      const recoil = Math.sin(hit * Math.PI * 3) * (1 - hit) * 8;
      const dockY = HEADER_TOP + headerHeight / 2;

      // Logo: sai do centro, faz um arco, é puxada pelo header e sobe.
      const arc = Math.sin(range(p, 0.02, impact) * Math.PI);
      const hoverY = lerp(vh / 2, meetY - gap, thrown) - arc * vh * 0.08;
      const joinedY = lerp(meetY + recoil, dockY, lift);
      const logoY = p < impact ? lerp(hoverY, meetY, magnet) : joinedY;
      const logoX = arc * vw * 0.09 * (1 - magnet);

      // Menor em voo (longe) e um leve "estalo" ao encaixar.
      const flightScale = endScale * 1.35;
      const scale =
        lerp(lerp(1, flightScale, thrown), endScale, magnet) *
        (1 + Math.sin(hit * Math.PI) * 0.09);

      const wobble = Math.sin(spin * Math.PI);
      const rotateX = wobble * TILT_X;
      const rotateY = Math.sin(spin * Math.PI * 2) * TILT_Y;
      const rotateZ = spin * 360 * TURNS_Z;

      // Depois do encaixe não há mais giro: usar transformação 2D deixa o SVG nítido.
      const flat = p >= impact;
      logo.dataset.flat = String(flat);
      logo.style.transform =
        `translate(-50%, -50%) translate(${logoX}px, ${logoY - vh / 2}px)` + (flat ? "" : " perspective(1100px)");
      body.style.transform = flat
        ? `scale(${scale})`
        : `scale3d(${scale}, ${scale}, ${scale}) rotateX(${rotateX}deg) rotateY(${rotateY}deg) rotateZ(${rotateZ}deg)`;
      // A espessura aparece no voo e some no encaixe, deixando a logo nítida.
      const thickness = range(p, 0.01, 0.14) * (1 - magnet);
      depth.style.setProperty("--depth", `${width * DEPTH_STEP * thickness}px`);
      depth.style.visibility = thickness < 0.01 ? "hidden" : "visible";

      // Header: surge de baixo, inclinado, e é atraído pela logo.
      const waitingY = lerp(meetY + gap + vh * 0.14, meetY + gap, arrive);
      const headerY = p < impact ? lerp(waitingY, meetY, magnet) : joinedY;
      const tilt = (1 - arrive) * 55 + (1 - magnet) * arrive * 16;
      header.style.opacity = String(range(p, headerIn, magnetStart - 0.04));
      header.style.transform =
        `translate3d(-50%, ${headerY - headerHeight / 2}px, 0) perspective(900px) ` +
        `rotateX(${tilt}deg) scale(${lerp(0.82, 1, arrive)})`;

      // Menu "abre" a partir da logo no momento do encaixe.
      header.style.setProperty("--reveal", String(easeOut(range(p, impact - 0.02, impact + 0.16))));
      header.dataset.docked = String(p >= impact);

      // Onda de choque do ímã.
      flash.style.opacity = String(p < impact ? 0 : 1 - hit);
      flash.style.transform = `translate(-50%, -50%) scale(${0.4 + easeOut(hit) * 1.8})`;
    };

    // A animação persegue o scroll com velocidade máxima, medida em tempo real
    // (igual em telas de 60 Hz ou 120 Hz).
    const tick = (now: number) => {
      const elapsed = last ? Math.min((now - last) / 1000, 0.05) : 1 / 60;
      last = now;
      const diff = target - current;
      const eased = Math.abs(diff) * (1 - Math.exp(-SMOOTHING * elapsed));
      const limit = elapsed / (diff > 0 ? MIN_DURATION : MIN_DURATION_BACK);
      current += Math.sign(diff) * Math.min(eased, limit);
      if (Math.abs(target - current) < 0.0004) current = target;
      render(current);
      if (current === target) {
        frame = 0;
        last = 0;
      } else {
        frame = requestAnimationFrame(tick);
      }
    };

    const readScroll = () => {
      if (motion.matches) return 1;
      const distance = scene.offsetHeight - window.innerHeight;
      return clamp((window.scrollY - scene.offsetTop) / Math.max(1, distance));
    };

    const onScroll = () => {
      target = readScroll();
      if (!frame) frame = requestAnimationFrame(tick);
    };

    // No celular a barra do navegador dispara "resize" durante o scroll,
    // então aqui só redesenhamos, sem pular a animação.
    const onResize = () => {
      render(current);
      onScroll();
    };

    const onMotionChange = () => {
      target = current = readScroll();
      render(current);
    };

    // Navegação por teclado: se o menu receber foco antes da hora, finaliza a animação.
    const onFocus = () => {
      if (target < 1) window.scrollTo({ top: scene.offsetTop + scene.offsetHeight - window.innerHeight });
    };

    onMotionChange(); // posição inicial, sem animar
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    motion.addEventListener("change", onMotionChange);
    header.addEventListener("focusin", onFocus);

    return () => {
      cancelAnimationFrame(frame);
      frame = 0;
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      motion.removeEventListener("change", onMotionChange);
      header.removeEventListener("focusin", onFocus);
    };
  }, []);

  return (
    <section ref={sceneRef} className={styles.scene} aria-label="Journey brand introduction">
      <header ref={headerRef} className={styles.header} data-docked="false">
        <div className={styles.surface} aria-hidden="true" />
        <div ref={flashRef} className={styles.flash} aria-hidden="true" />
        <nav className={`${styles.nav} ${styles.navLeft}`} aria-label={dictionary.navigation.ariaLabel}>
          {leftItems.map((item) => (
            <StaticLink key={item.label} item={item} />
          ))}
          {/* No celular só o Instagram aparece, do lado esquerdo, para equilibrar o header. */}
          <span className={styles.mobileOnly}>
            <StaticLink item={rightItems[0]} />
          </span>
        </nav>
        <div ref={slotRef} className={styles.logoSlot} aria-hidden="true" />
        <nav className={`${styles.nav} ${styles.navRight}`} aria-label={dictionary.navigation.ariaLabel}>
          {rightItems.map((item) => (
            <StaticLink key={item.label} item={item} />
          ))}
          <span className={styles.utility}>
            <ThemeToggle labels={dictionary.theme} />
            <Link
              className={styles.locale}
              href={`/${alternateLocale}`}
              aria-label={dictionary.navigation.switchLanguage}
            >
              {dictionary.navigation.language}
            </Link>
          </span>
        </nav>
      </header>

      <div ref={logoRef} className={styles.logo}>
        <div className={styles.entrance}>
          <div ref={bodyRef} className={styles.logoBody}>
            <div ref={depthRef} className={styles.depth} aria-hidden="true" />
            <div ref={frontRef} className={styles.front}>
              <JourneyLogo title="Journey" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}