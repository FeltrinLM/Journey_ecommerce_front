"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import Image from "next/image";
import { DROP, type Media } from "@/lib/drop";
import styles from "@/styles/drop.module.css";

const TEXT = {
  pt: { drop: "Drop", scroll: "Role para ver", front: "Frente", model: "Manequim", previous: "Anteriores", next: "Próximas" },
  en: { drop: "Drop", scroll: "Scroll to see", front: "Front", model: "Mannequin", previous: "Previous", next: "Next" },
};

const vars = (values: Record<string, number>) => values as CSSProperties;

/** Foto ou vídeo do drop; sem arquivo, mostra o PLACEHOLDER. */
function Slot({ media, sizes = "50vw" }: { media: Media; sizes?: string }) {
  return (
    <div className={styles.media}>
      {!media.src ? (
        <div className={styles.placeholder} role="img" aria-label={`Placeholder: ${media.alt}`}>
          <strong>PLACEHOLDER</strong>
          <span>
            {media.video ? "▶ " : ""}
            {media.alt}
          </span>
        </div>
      ) : media.video ? (
        <video src={media.src} aria-label={media.alt} autoPlay muted loop playsInline />
      ) : (
        <Image src={media.src} alt={media.alt} fill sizes={sizes} />
      )}
    </div>
  );
}

type Look = (typeof DROP.looks)[number];
type Pose = Look["pose"];
type Point = { x: number; y: number };

/** PLACEHOLDER: manequins em três poses. `back` fica atrás da roupa e `front`, na frente. */
const POSES: Record<Pose, { back: ReactNode; front: ReactNode }> = {
  // Em pé, cabeça baixa, ajeitando a camisa.
  tug: {
    back: (
      <>
        <ellipse cx="77" cy="28" rx="10" ry="13" transform="rotate(24 77 28)" />
        <path data-limb d="M73 36 L70 48" />
        <ellipse cx="47" cy="236" rx="11" ry="5" />
        <ellipse cx="90" cy="236" rx="11" ry="5" />
      </>
    ),
    front: (
      <>
        <path data-limb d="M41 81 L37 98 L68 90" />
        <path data-limb d="M96 78 L99 101 L86 120" />
      </>
    ),
  },
  // Pernas abertas, mãos juntas no peito, rosto de lado.
  wide: {
    back: (
      <>
        <ellipse cx="67" cy="23" rx="10" ry="13" transform="rotate(-8 67 23)" />
        <path d="M58 21 L53 27 L59 29 Z" />
        <path data-limb d="M69 33 L69 44" />
        <ellipse cx="37" cy="237" rx="12" ry="5" />
        <ellipse cx="103" cy="237" rx="12" ry="5" />
      </>
    ),
    front: (
      <>
        <path data-limb d="M41 76 L39 94 L66 76" />
        <path data-limb d="M98 77 L99 95 L73 76" />
        <circle cx="69.5" cy="73" r="5.5" />
      </>
    ),
  },
  // Sentado, relaxado, com as pernas esticadas.
  seated: {
    back: (
      <>
        <path data-chair d="M108 96 Q118 98 116 116 L110 154 M54 160 L108 154 M62 160 L60 236 M106 155 L116 232" />
        <ellipse cx="70" cy="59" rx="10" ry="13" transform="rotate(20 70 59)" />
        <path data-limb d="M74 68 L77 80" />
        <ellipse cx="29" cy="231" rx="11" ry="5" transform="rotate(12 29 231)" />
        <ellipse cx="57" cy="236" rx="11" ry="5" />
      </>
    ),
    front: (
      <>
        <path data-limb d="M46 120 L39 142 L52 153" />
        <path data-limb d="M107 110 L111 135 L94 153" />
      </>
    ),
  },
};

/**
 * Fundos: uma forma simples atrás de cada modelo. Todas ficam entre x=10 e x=130
 * (a grade vai de 0 a 140): essa margem impede que o fundo encoste no do vizinho.
 */
const BACKDROPS: ReactNode[] = [
  <circle key="circle" cx="70" cy="92" r="60" />,
  // Triângulo invertido, achatado e de cantos arredondados.
  <path key="triangle" d="M26 58H114Q130 58 123.3 72.5L76.7 173.5Q70 188 63.3 173.5L16.7 72.5Q10 58 26 58Z" />,
  <rect key="rect" x="22" y="34" width="96" height="190" />,
];

/** O ponto está dentro do contorno? */
function inside(x: number, y: number, points: number[][]) {
  let result = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [xi, yi] = points[i];
    const [xj, yj] = points[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) result = !result;
  }
  return result;
}

const parse = (area: string) => area.split(" ").map((point) => point.split(",").map(Number));

/** Partículas que saem do ponto de contato e varrem a peça uma vez. */
function sparks(area: string, from: Point) {
  const points = parse(area);
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const list: { dx: number; dy: number; r: number; delay: number }[] = [];
  for (let attempt = 0; attempt < 900 && list.length < 90; attempt++) {
    const x = left + Math.random() * (right - left);
    const y = top + Math.random() * (bottom - top);
    if (!inside(x, y, points)) continue;
    const dx = x - from.x;
    const dy = y - from.y;
    // Quanto mais longe, mais tarde: parece uma onda passando pela peça.
    list.push({ dx, dy, r: 0.35 + Math.random() * 0.75, delay: Math.hypot(dx, dy) * 7 });
  }
  return list;
}

/** Posição do mouse (ou do toque) na grade do desenho. */
function contact(event: MouseEvent<SVGElement>): Point {
  const matrix = event.currentTarget.ownerSVGElement!.getScreenCTM()!.inverse();
  const { x, y } = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix);
  return { x, y };
}

/** Quantos modelos aparecem por vez: 1 no celular, 3 nas telas maiores. */
const MOBILE = "(max-width: 720px)";
const subscribeMobile = (onChange: () => void) => {
  const query = window.matchMedia(MOBILE);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};

const STILL = "(prefers-reduced-motion: reduce)";
const subscribeMotion = (onChange: () => void) => {
  const query = window.matchMedia(STILL);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};

const TRANSITION_MS = 800; // tempo mínimo entre dois slides
const QUIET_MS = 200; // pausa que separa um gesto de scroll do próximo

/** Meio do contorno, para posicionar o card. */
function center(area: string) {
  const points = parse(area);
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  return { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2 };
}

export function DropShowcase({ locale }: { locale: "pt" | "en" }) {
  const text = TEXT[locale];
  const rootRef = useRef<HTMLElement>(null);
  const deckRef = useRef<HTMLElement>(null);
  const [slide, setSlide] = useState(0); // 0 = vídeo; depois os modelos e, no fim, as peças
  const slideRef = useRef(0);
  const pages = Array.from({ length: Math.ceil(DROP.products.length / 4) }, (_, i) => DROP.products.slice(i * 4, i * 4 + 4));
  const [active, setActive] = useState<string | null>(null); // peça sob o mouse ou tocada
  const [burst, setBurst] = useState<{ key: string; from: Point; id: number; list: ReturnType<typeof sparks> } | null>(null);
  const show = (key: string, area: string, from: Point) => {
    setActive(key);
    setBurst((old) => ({ key, from, id: (old?.id ?? 0) + 1, list: sparks(area, from) }));
  };
  const perPage = useSyncExternalStore(subscribeMobile, () => (window.matchMedia(MOBILE).matches ? 1 : 3), () => 3);
  const groups = Array.from({ length: Math.ceil(DROP.looks.length / perPage) }, (_, i) =>
    DROP.looks.slice(i * perPage, (i + 1) * perPage),
  );
  const still = useSyncExternalStore(subscribeMotion, () => window.matchMedia(STILL).matches, () => false);
  const total = 1 + groups.length + pages.length;
  const current = Math.min(slide, total - 1);
  const step = current - 1; // grupo de modelos na tela
  const endPage = current - 1 - groups.length; // página de peças na tela
  const money = new Intl.NumberFormat(locale === "pt" ? "pt-BR" : "en-US", { style: "currency", currency: "BRL" });
  const name = DROP.name[locale];

  const goTo = useCallback((next: number) => {
    slideRef.current = next;
    setSlide(next);
    setActive(null);
  }, []);
  const turn = (direction: number) => goTo(1 + groups.length + ((endPage + direction + pages.length) % pages.length));

  // --p (0 a 1): quanto o visitante já rolou o vídeo.
  useEffect(() => {
    const deck = deckRef.current!;
    let shown = -1;
    let frame = 0;

    const tick = () => {
      const rect = deck.getBoundingClientRect();
      const target = Math.min(1, Math.max(0, -rect.top / Math.max(1, rect.height - window.innerHeight)));
      // Persegue o scroll com um pouco de inércia, como no header.
      let next = shown < 0 ? target : shown + (target - shown) * 0.14;
      if (Math.abs(target - next) < 0.001) next = target;
      shown = next;
      deck.style.setProperty("--p", next.toFixed(4));
      frame = next === target ? 0 : requestAnimationFrame(tick);
    };
    const update = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  // Sem barra de rolagem nesta página.
  useEffect(() => {
    const { style } = document.documentElement;
    const before = style.scrollbarWidth;
    style.scrollbarWidth = "none";
    return () => {
      style.scrollbarWidth = before;
    };
  }, []);

  // Depois do vídeo, cada gesto (roda, dedo ou teclado) passa um slide, sem mover a página.
  useEffect(() => {
    if (still) return;
    const deck = deckRef.current!;
    let lastStep = -TRANSITION_MS;
    let lastWheel = -QUIET_MS;
    let lastSize = 0;
    let lastDirection = 0;
    let captured = false; // este gesto já trocou de slide
    let scrolled = false; // este gesto começou rolando o vídeo

    /** Quanto falta rolar até o fim do vídeo: 0 = palco no lugar; negativo = já passou. */
    const remaining = () => deck.getBoundingClientRect().bottom - window.innerHeight;
    const wants = (direction: number) =>
      Math.abs(remaining()) <= 8 && (direction > 0 ? slideRef.current < total - 1 : slideRef.current > 0);
    const move = (direction: number) => {
      const now = performance.now();
      if (now - lastStep < TRANSITION_MS) return;
      lastStep = now;
      goTo(Math.min(total - 1, Math.max(0, slideRef.current + direction)));
    };

    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey || !event.deltaY) return; // ctrl + roda é zoom
      const direction = Math.sign(event.deltaY);
      const size = Math.abs(event.deltaY) * (event.deltaMode === 1 ? 16 : 1);
      // A inércia do touchpad continua mandando eventos: ela conta como o mesmo gesto.
      const fresh =
        event.timeStamp - lastWheel > QUIET_MS ||
        direction !== lastDirection ||
        (size > 40 && size > lastSize * 2 && performance.now() - lastStep > TRANSITION_MS);
      lastWheel = event.timeStamp;
      lastSize = size;
      lastDirection = direction;
      if (fresh) captured = scrolled = false;

      if (captured) return event.preventDefault();
      if (wants(direction)) {
        event.preventDefault();
        if (!scrolled) {
          captured = true;
          move(direction);
        }
        return;
      }
      scrolled = true;
      // O gesto que termina o vídeo para nele, sem passar direto.
      const left = remaining();
      if (direction > 0 && left > 8 && size >= left) {
        event.preventDefault();
        window.scrollBy({ top: left, behavior: "instant" });
      }
    };

    let startY = 0;
    let touch: "slide" | "scroll" | null = null;
    let moved = false;
    const onTouchStart = (event: TouchEvent) => {
      startY = event.touches[0].clientY;
      touch = null;
      moved = false;
    };
    const onTouchMove = (event: TouchEvent) => {
      if (event.touches.length > 1) return;
      const distance = startY - event.touches[0].clientY;
      if (!touch && distance) touch = wants(Math.sign(distance)) ? "slide" : "scroll";
      if (touch !== "slide") return;
      if (event.cancelable) event.preventDefault();
      if (!moved && Math.abs(distance) > 30) {
        moved = true;
        move(Math.sign(distance));
      }
    };

    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (target.closest("input, textarea, select") || (event.key === " " && target.closest("button, a"))) return;
      const down = event.key === "ArrowDown" || event.key === "PageDown" || (event.key === " " && !event.shiftKey);
      const up = event.key === "ArrowUp" || event.key === "PageUp" || (event.key === " " && event.shiftKey);
      const direction = down ? 1 : up ? -1 : 0;
      if (!direction || !wants(direction)) return;
      event.preventDefault();
      if (!event.repeat) move(direction);
    };

    // Se a página voltar para antes do vídeo por outro caminho (menu, por exemplo), recomeça.
    const onScroll = () => {
      if (slideRef.current && remaining() > window.innerHeight * 0.25) goTo(0);
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onScroll);
    };
  }, [total, still, goTo]);

  return (
    <main className={styles.page}>
      {/* Um único palco: o vídeo, os modelos e as peças se revezam no mesmo lugar. */}
      <section ref={deckRef} className={styles.deck} data-paged={pages.length > 1}>
        <div className={styles.stage} onClick={() => setActive(null)}>
          {/* 1. O filme abre até ocupar a tela, e o título se separa. */}
          <div className={styles.film} data-active={current === 0} inert={current !== 0 && !still}>
            <div className={styles.screen}>
              <Slot media={DROP.film} sizes="100vw" />
            </div>
            <h1 className={styles.title}>
              <span>{text.drop}</span>
              <span>{DROP.number}</span>
            </h1>
            <div className={styles.caption}>
              <h2>{name}</h2>
              <p>{DROP.tagline[locale]}</p>
            </div>
            <p className={styles.hint}>{text.scroll} ↓</p>
          </div>

          {/* 2. Modelos vestindo o drop. */}
          {groups.map((group, g) => (
            <div key={`${perPage}-${g}`} className={styles.group} data-active={g === step} inert={g !== step && !still}>
              {group.map((look, i) => {
                const number = g * perPage + i + 1;
                const flip = perPage > 1 && i === perPage - 1; // no último, o card abre para a esquerda
                const pose = look.src ? null : POSES[look.pose];
                const backdrop = BACKDROPS[(number - 1) % BACKDROPS.length];
                return (
                  <figure key={number} className={styles.look} style={vars({ "--i": i })}>
                    <svg className={styles.backdrop} viewBox="0 0 140 250" aria-hidden="true">
                      {backdrop}
                    </svg>
                    {look.src && (
                      <Image src={look.src} alt={`Look ${number}`} fill sizes="(max-width: 720px) 90vw, 33vw" className={styles.cutout} />
                    )}

                    <svg className={styles.areas} viewBox="0 0 140 250" data-photo={Boolean(look.src)}>
                      {pose && (
                        <g className={styles.body} role="img" aria-label={`Placeholder: ${text.model} ${number}`}>
                          {pose.back}
                        </g>
                      )}

                      {look.pieces.map((piece) => {
                        const key = `${number}-${piece.id}`;
                        const lit = active === key;
                        return (
                          <g key={key} data-active={lit}>
                            <polygon
                              points={piece.area}
                              style={look.src ? undefined : { fill: piece.tone }}
                              tabIndex={0}
                              role="button"
                              aria-label={`${piece[locale]}, ${money.format(piece.price)}`}
                              onPointerEnter={(event) => event.pointerType === "mouse" && show(key, piece.area, contact(event))}
                              onPointerLeave={(event) => event.pointerType === "mouse" && setActive(null)}
                              onFocus={(event) => event.currentTarget.matches(":focus-visible") && show(key, piece.area, center(piece.area))}
                              onBlur={() => setActive(null)}
                              onClick={(event) => {
                                event.stopPropagation();
                                if (!lit) show(key, piece.area, contact(event));
                              }}
                            />
                          </g>
                        );
                      })}

                      {pose && <g className={styles.body}>{pose.front}</g>}

                      {burst && burst.key === active && active.startsWith(`${number}-`) && (
                        <g
                          key={burst.id}
                          className={styles.sparks}
                          data-light={look.pieces.find((p) => `${number}-${p.id}` === active)?.tone !== "#1d1d20"}
                        >
                          {burst.list.map((spark, s) => (
                            <circle
                              key={s}
                              cx={burst.from.x}
                              cy={burst.from.y}
                              r={spark.r}
                              style={{ "--dx": `${spark.dx}px`, "--dy": `${spark.dy}px`, animationDelay: `${spark.delay}ms` } as CSSProperties}
                            />
                          ))}
                        </g>
                      )}
                    </svg>

                    {look.pieces.map((piece) => {
                      const top = Math.min(68, Math.max(30, center(piece.area).y / 2.5));
                      return (
                        <div
                          key={piece.id}
                          className={styles.card}
                          data-open={active === `${number}-${piece.id}`}
                          data-flip={flip}
                          data-low={center(piece.area).y > 125}
                          style={vars({ "--top": top })}
                          aria-hidden="true"
                        >
                          <div className={styles.cardPhoto}>
                            <strong>PLACEHOLDER</strong>
                            <span>{text.front}</span>
                          </div>
                          <small>
                            {text.drop} {DROP.number}
                          </small>
                          <h3>{piece[locale]}</h3>
                          <p>{money.format(piece.price)}</p>
                          <p className={styles.sizes}>{piece.sizes.join(" · ")}</p>
                        </div>
                      );
                    })}
                  </figure>
                );
              })}
            </div>
          ))}
          {groups.length > 1 && step >= 0 && step < groups.length && (
            <p className={styles.counter}>
              {step + 1} / {groups.length}
            </p>
          )}

          {/* 3. Mini catálogo, só com as peças deste drop. */}
          {pages.map((items, page) => (
            <ul key={page} className={styles.grid} data-active={page === endPage} inert={page !== endPage && !still}>
              {items.map((piece, i) => (
                <li key={piece.en} style={vars({ "--i": i })}>
                  <div className={styles.photo}>
                    <strong>PLACEHOLDER</strong>
                    <span>{text.front}</span>
                  </div>
                  <small>
                    {text.drop} {DROP.number}
                  </small>
                  <h3>{piece[locale]}</h3>
                  <p>{money.format(piece.price)}</p>
                  <p className={styles.sizes}>{piece.sizes.join(" · ")}</p>
                </li>
              ))}
            </ul>
          ))}
          {pages.length > 1 && endPage >= 0 && (
            <div className={styles.arrows}>
              <button type="button" aria-label={text.previous} onClick={() => turn(-1)}>←</button>
              <span aria-live="polite">
                {endPage + 1} / {pages.length}
              </span>
              <button type="button" aria-label={text.next} onClick={() => turn(1)}>→</button>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}