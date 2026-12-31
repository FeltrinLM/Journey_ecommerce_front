"use client";

import { useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Dictionary, Locale } from "@/lib/i18n";
import { JourneyLogo } from "@/components/journey-logo";
import { ThemeToggle } from "@/components/theme-toggle";
import styles from "@/styles/scroll-header.module.css";

type Props = { locale: Locale; dictionary: Dictionary };

/* ---------- Páginas do menu ---------- */

type PageId = "newDrop" | "story" | "contact" | "pieces";
type NavId = PageId | "instagram";
/** `slots`: os 4 lugares do header (2 de cada lado). `drop`: a página pendurada. */
type Arrangement = { slots: NavId[]; drop: PageId };
type NavPositions = Map<string, { x: number; y: number }>;

/** Trecho da URL de cada página. A tela inicial ("") é o novo drop. */
const PATHS: Record<PageId, string> = { newDrop: "", story: "manifest", contact: "contact", pieces: "pieces" };
const DEFAULT: Arrangement = { slots: ["story", "pieces", "contact", "instagram"], drop: "newDrop" };
const NAV_KEY = "journey:nav";
const SWAP_MS = 750;
const SEARCH_MS = 600; // abrir e fechar a busca
const SEARCH_MAX = 520; // quanto a barra pode crescer além da lupa (px)

/** A página escolhida desce, e a que estava pendurada ocupa o lugar dela. */
function swap({ slots, drop }: Arrangement, next: PageId): Arrangement {
  if (next === drop) return { slots, drop };
  return { slots: slots.map((id) => (id === next ? drop : id)), drop: next };
}

function readArrangement(): Arrangement | null {
  try {
    const saved = JSON.parse(sessionStorage.getItem(NAV_KEY) ?? "null") as Arrangement | null;
    if (!saved) return null;
    const ids = [...saved.slots, saved.drop];
    const valid = ids.length === 5 && ["instagram", ...Object.keys(PATHS)].every((id) => ids.includes(id as NavId));
    return valid && saved.drop in PATHS ? saved : null;
  } catch {
    return null;
  }
}

/** Posição de cada item dentro do header, ignorando transformações em andamento. */
function measure(header: HTMLElement): NavPositions {
  const positions: NavPositions = new Map();
  header.querySelectorAll<HTMLElement>("[data-nav-id]").forEach((element) => {
    let x = 0;
    let y = 0;
    for (let node: HTMLElement | null = element; node && node !== header; node = node.offsetParent as HTMLElement | null) {
      x += node.offsetLeft;
      y += node.offsetTop;
    }
    positions.set(element.dataset.navId!, { x, y });
  });
  return positions;
}

/* ---------- Ajustes da animação ---------- */

/** Momentos da timeline, em fração do scroll total (0 a 1). */
const TIMELINE = {
  headerIn: 0.2, // header começa a surgir
  magnetStart: 0.38, // os dois começam a se atrair
  impact: 0.56, // encaixe
  liftStart: 0.58, // conjunto começa a subir
  dropIn: 0.86, // a página atual desce do header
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
/** A partir deste ponto a animação conta como terminada e a página é liberada. */
const DONE = 0.99;

/* ---------- Posição salva (recarregar) ---------- */

/** sessionStorage vale só para a aba atual: uma visita nova vê a animação de novo. */
const SCROLL_KEY = "journey:scroll";

/** Roda antes de o React carregar, para a logo gigante não piscar ao recarregar. */
const PRE_PAINT_SCRIPT = `try{if(!location.hash&&Number(sessionStorage.getItem("${SCROLL_KEY}"))>0){var d=document.documentElement;d.setAttribute("data-restoring","");setTimeout(function(){d.removeAttribute("data-restoring")},3000)}}catch(e){}`;

function readSavedScroll() {
  try {
    return Number(sessionStorage.getItem(SCROLL_KEY)) || 0;
  } catch {
    return 0; // armazenamento bloqueado pelo navegador
  }
}

function saveScroll() {
  try {
    sessionStorage.setItem(SCROLL_KEY, String(Math.round(window.scrollY)));
  } catch {
    // sem armazenamento, apenas não restaura
  }
}

/* ---------- Trava do scroll ---------- */

/**
 * Esconde tudo o que vem depois da cena, e assim a página passa a acabar junto com
 * a animação do header. Devolve a função que mostra o conteúdo de novo.
 * Elementos fixos (gavetas, avisos) não aumentam a página e ficam como estão.
 */
function hideContentAfter(scene: HTMLElement) {
  const hidden: { element: HTMLElement; display: string }[] = [];
  for (let node = scene; node !== document.body && node.parentElement; node = node.parentElement) {
    for (let next = node.nextElementSibling; next; next = next.nextElementSibling) {
      if (!(next instanceof HTMLElement) || getComputedStyle(next).position === "fixed") continue;
      hidden.push({ element: next, display: next.style.display });
      next.style.display = "none";
    }
  }
  return () => hidden.forEach(({ element, display }) => (element.style.display = display));
}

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

function SearchIcon() {
  return (
    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="M15.5 15.5 21 21" />
    </svg>
  );
}

/**
 * Calcula quanto a barra de busca pode crescer sem encostar no menu:
 * `extra` é o crescimento da barra e `squeeze`, quanto o espaço da logo encolhe.
 */
function measureSearch(header: HTMLElement, slot: HTMLElement) {
  header.style.setProperty("--search", "0");
  const columns = getComputedStyle(header).gridTemplateColumns.split(" ").map(parseFloat);
  const mobile = window.matchMedia("(max-width: 720px)").matches;
  const minSlot = mobile ? 70 : window.innerWidth <= 1020 ? 110 : 160;
  const squeeze = Math.max(0, slot.offsetWidth - minSlot);

  let free = columns[1]; // no celular o menu fica na linha de baixo
  if (!mobile) {
    free = Math.min(
      ...Array.from(header.querySelectorAll("nav"), (nav) => {
        const items = Array.from(nav.children) as HTMLElement[];
        const gap = parseFloat(getComputedStyle(nav).columnGap) || 0;
        const used = items.reduce((total, item) => total + item.offsetWidth, gap * (items.length - 1));
        return nav.clientWidth - used - 16; // margem que sobra de cada lado
      }),
    );
  }

  const extra = Math.max(0, Math.min(SEARCH_MAX, 2 * free + squeeze - (mobile ? 6 : 0)));
  header.style.setProperty("--extra", `${extra}px`);
  header.style.setProperty("--squeeze", `${squeeze}px`);
}

function AccountIcon() {
  return (
    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5" />
    </svg>
  );
}

function CartIcon() {
  return (
    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 4h2.5l2.2 11.2h10.1L20.5 7H6.2" />
      <circle cx="9" cy="19.5" r="1.3" />
      <circle cx="17" cy="19.5" r="1.3" />
    </svg>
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

  const pathname = usePathname();
  const section = pathname.split("/")[2] ?? "";
  const active = (Object.keys(PATHS) as PageId[]).find((id) => PATHS[id] === section) ?? "newDrop";
  const isHome = active === "newDrop";
  const wasHome = useRef<boolean | null>(null);
  const swapPositionsRef = useRef<NavPositions | null>(null);
  const [arrangement, setArrangement] = useState(() => swap(DEFAULT, active));
  const [searchOpen, setSearchOpen] = useState(false);
  const searchRef = useRef<HTMLFormElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const searchAmount = useRef(0); // 0 = fechada, 1 = aberta
  const redraw = useRef<() => void>(() => {});

  const labels: Record<NavId, string> = {
    newDrop: dictionary.navigation.newDrop,
    story: dictionary.navigation.story,
    contact: dictionary.navigation.contact,
    pieces: dictionary.navigation.pieces,
    instagram: "Instagram",
  };
  const accountLabel = locale === "pt" ? "Minha conta" : "My account";
  const cartLabel = locale === "pt" ? "Carrinho de compras" : "Shopping cart";
  const searchLabel = locale === "pt" ? "Procurar" : "Search";
  const searchPlaceholder = locale === "pt" ? "Procurar…" : "Search…";

  // Recupera a ordem do menu depois de recarregar.
  useLayoutEffect(() => {
    const saved = readArrangement();
    if (saved) setArrangement(swap(saved, active));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Mudou de página: guarda as posições atuais e só então troca os lugares.
  useLayoutEffect(() => {
    if (arrangement.drop === active) return;
    const header = headerRef.current;
    if (header) {
      const measured = measure(header);
      if (swapPositionsRef && typeof swapPositionsRef === "object") {
        swapPositionsRef.current = measured;
      }
    }
    setArrangement(swap(arrangement, active));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  // Anima cada item do lugar antigo até o novo.
  useLayoutEffect(() => {
    const from =
      swapPositionsRef && typeof swapPositionsRef === "object" ? swapPositionsRef.current : null;
    if (!from) return;
    swapPositionsRef.current = null;

    try {
      sessionStorage.setItem(NAV_KEY, JSON.stringify(arrangement));
    } catch {
      // sem armazenamento, a ordem volta ao padrão ao recarregar
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const header = headerRef.current!;
    measure(header).forEach((to, id) => {
      const before = from.get(id);
      if (!before) return;
      const dx = before.x - to.x;
      const dy = before.y - to.y;
      if (!dx && !dy) return;

      const element = header.querySelector<HTMLElement>(`[data-nav-id="${id}"]`)!;
      const goingDown = id === arrangement.drop;
      // Um passa por baixo e o outro por cima, para não se atropelarem.
      const arc = goingDown ? 22 : -10;
      const plain = { backgroundColor: "transparent", borderColor: "transparent" };
      element.animate(
        [
          { transform: `translate(${dx}px, ${dy}px)`, ...(goingDown ? plain : {}) },
          { transform: `translate(${dx / 2}px, ${dy / 2 + arc}px) scale(${goingDown ? 1.18 : 0.92})`, offset: 0.5 },
          { transform: "none" },
        ],
        { duration: SWAP_MS, easing: "cubic-bezier(.65, 0, .35, 1)" },
      );
      if (goingDown) element.focus({ preventScroll: true });
    });
  }, [arrangement]);

  // Abre e fecha a busca, redesenhando a logo quadro a quadro para ela acompanhar.
  useLayoutEffect(() => {
    const header = headerRef.current!;
    const from = searchAmount.current;
    const to = searchOpen ? 1 : 0;
    if (searchOpen) {
      measureSearch(header, slotRef.current!);
      header.style.setProperty("--search", String(from));
      inputRef.current!.focus({ preventScroll: true });
    }
    if (from === to) return;

    const duration = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : SEARCH_MS;
    const start = performance.now();
    let frame = 0;
    const step = (now: number) => {
      const t = duration ? clamp((now - start) / duration) : 1;
      searchAmount.current = lerp(from, to, easeInOut(t));
      redraw.current();
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [searchOpen]);

  // Com a busca aberta, refaz as contas se a janela ou o menu mudarem.
  useLayoutEffect(() => {
    if (!searchOpen) return;
    const update = () => {
      measureSearch(headerRef.current!, slotRef.current!);
      redraw.current();
    };
    const closeOutside = (event: PointerEvent) => {
      if (!headerRef.current!.contains(event.target as Node)) setSearchOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSearchOpen(false);
    };
    // Espera a troca de lugares terminar antes de medir de novo.
    const timer = window.setTimeout(update, SWAP_MS);
    window.addEventListener("resize", update);
    window.addEventListener("pointerdown", closeOutside);
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("resize", update);
      window.removeEventListener("pointerdown", closeOutside);
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [searchOpen, arrangement]);

  const renderItem = (id: NavId, className: string) =>
    id === "instagram" ? (
      <a
        key={id}
        data-nav-id={id}
        className={className}
        href="https://www.instagram.com/journey_brasil/"
        target="_blank"
        rel="noreferrer"
      >
        {labels[id]}
      </a>
    ) : (
      <Link
        key={id}
        data-nav-id={id}
        className={className}
        href={`/${locale}${PATHS[id] ? `/${PATHS[id]}` : ""}`}
        scroll={false}
        aria-current={id === arrangement.drop ? "page" : undefined}
      >
        {labels[id]}
      </Link>
    );

  useLayoutEffect(() => {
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
    let showContent: (() => void) | null = null; // preenchido enquanto o scroll está travado

    const setLocked = (locked: boolean) => {
      if (locked && !showContent) showContent = hideContentAfter(scene);
      else if (!locked && showContent) {
        showContent();
        showContent = null;
      }
    };

    const render = (p: number) => {
      // Vale para o que está na tela (p), não para o quanto já se rolou.
      setLocked(p < DONE);
      const vw = document.documentElement.clientWidth;
      const vh = window.innerHeight;
      header.style.setProperty("--search", String(searchAmount.current));
      // Quanto o meio do header saiu do centro por causa da busca.
      const shift = slot.offsetLeft + slot.offsetWidth / 2 - header.offsetWidth / 2;
      header.style.setProperty("--shift", `${shift}px`);
      // Rolou de volta para a animação: a busca se fecha.
      if (p < TIMELINE.impact) setSearchOpen(false);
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
      const slotDelta = slot.offsetTop + slot.offsetHeight / 2 - headerHeight / 2;
      const logoY = p < impact ? lerp(hoverY, meetY + slotDelta, magnet) : joinedY + slotDelta;
      const logoX = arc * vw * 0.09 * (1 - magnet) + (p >= impact ? shift : 0);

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
      if (flat) scene.dataset.restored = "true"; // a entrada não se repete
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
      header.style.setProperty("--drop", String(easeOut(range(p, TIMELINE.dropIn, 1))));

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
      // Fora da tela inicial o header já fica montado no topo.
      if (!isHome || motion.matches) return 1;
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

    history.scrollRestoration = "manual";
    if (isHome && wasHome.current === false) {
      // Voltou de outra página: continua com o header no topo (dá para rolar para cima e rever).
      window.scrollTo({ top: scene.offsetTop + scene.offsetHeight - window.innerHeight, behavior: "instant" });
    } else if (isHome && wasHome.current === null) {
      // Recarregou: volta para onde estava.
      const saved = window.location.hash ? 0 : readSavedScroll();
      if (saved > 0) {
        scene.dataset.restored = "true";
        window.scrollTo({ top: saved, behavior: "instant" });
      }
    } else if (!isHome) {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
    wasHome.current = isHome;

    redraw.current = () => render(current);
    onMotionChange(); // posição inicial, sem animar
    document.documentElement.removeAttribute("data-restoring");
    if (isHome) window.addEventListener("scroll", saveScroll, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    motion.addEventListener("change", onMotionChange);
    header.addEventListener("focusin", onFocus);

    return () => {
      cancelAnimationFrame(frame);
      frame = 0;
      setLocked(false);
      window.removeEventListener("scroll", saveScroll);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      motion.removeEventListener("change", onMotionChange);
      header.removeEventListener("focusin", onFocus);
    };
  }, [isHome]);

  return (
    <section ref={sceneRef} className={styles.scene} data-compact={!isHome} aria-label="Journey brand introduction">
      <script
        type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: PRE_PAINT_SCRIPT }}
      />
      <header ref={headerRef} className={styles.header} data-docked="false">
        <div className={styles.surface} aria-hidden="true" />
        <div ref={flashRef} className={styles.flash} aria-hidden="true" />
        <div className={`${styles.edge} ${styles.edgeLeft}`}>
          <ThemeToggle labels={dictionary.theme} />
          <form
            ref={searchRef}
            role="search"
            className={styles.search}
            data-open={searchOpen}
            onSubmit={(event) => event.preventDefault()}
          >
            <input
              ref={inputRef}
              className={styles.searchInput}
              type="search"
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder}
              tabIndex={searchOpen ? 0 : -1}
            />
            <button
              type="button"
              className={styles.searchButton}
              aria-label={searchLabel}
              aria-expanded={searchOpen}
              title={searchLabel}
              onClick={() => setSearchOpen((open) => !open)}
            >
              <SearchIcon />
            </button>
          </form>
        </div>
        <nav className={`${styles.nav} ${styles.navLeft}`} aria-label={dictionary.navigation.ariaLabel}>
          {arrangement.slots.slice(0, 2).map((id) => renderItem(id, styles.link))}
        </nav>
        <div ref={slotRef} className={styles.logoSlot} aria-hidden="true" />
        <nav className={`${styles.nav} ${styles.navRight}`} aria-label={dictionary.navigation.ariaLabel}>
          {arrangement.slots.slice(2).map((id) => renderItem(id, styles.link))}
        </nav>
        <div className={`${styles.edge} ${styles.edgeRight}`}>
          {/* Ainda sem ação: ligue aqui a página de conta e o carrinho. */}
          <button type="button" className={styles.iconButton} aria-label={accountLabel} title={accountLabel}>
            <AccountIcon />
          </button>
          <button type="button" className={styles.iconButton} aria-label={cartLabel} title={cartLabel}>
            <CartIcon />
          </button>
        </div>
        <div className={styles.drop}>{renderItem(arrangement.drop, `${styles.link} ${styles.current}`)}</div>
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