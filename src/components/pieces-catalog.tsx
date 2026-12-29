"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { PIECES, TYPES, type Piece, type PieceType, type SizeGroup } from "@/lib/pieces";
import styles from "@/styles/pieces.module.css";

type Locale = "pt" | "en";
type Sort = "best" | "priceAsc" | "priceDesc" | "az" | "za" | "newest" | "oldest";
type Filters = { types: PieceType[]; sizes: string[]; min: number | null; max: number | null };

const PER_PAGE = 4;
const DURATION = 800; // duração da troca (ms); igual à do CSS

const EMPTY: Filters = { types: [], sizes: [], min: null, max: null };

const TEXT = {
  pt: {
    previous: "Anteriores", next: "Próximas", filter: "Filtrar", close: "Fechar",
    order: "Ordenar", type: "Tipo de peça", size: "Tamanho", price: "Preço", from: "De", to: "Até", apply: "Aplicar",
    clear: "Limpar filtros", show: "Ver", pieces: "peças", piece: "peça", soldOut: "Esgotado",
    empty: "Nenhuma peça com esses filtros.", front: "Frente", back: "Costas", model: "Modelo",
    notice: "Catálogo de demonstração: fotos, nomes e preços são placeholders.",
    groups: { letter: "Camisetas, regatas, moletons e jaquetas", number: "Calças e bermudas", sock: "Meias" },
    sorts: {
      priceAsc: "Preço: menor ao maior", priceDesc: "Preço: maior ao menor", az: "A - Z", za: "Z - A",
      newest: "Mais novo ao mais antigo", oldest: "Mais antigo ao mais novo", best: "Mais vendidos",
    },
  },
  en: {
    previous: "Previous", next: "Next", filter: "Filter", close: "Close",
    order: "Sort", type: "Type", size: "Size", price: "Price", from: "From", to: "To", apply: "Apply",
    clear: "Clear filters", show: "Show", pieces: "pieces", piece: "piece", soldOut: "Sold out",
    empty: "No pieces match these filters.", front: "Front", back: "Back", model: "Model",
    notice: "Demo catalog: photos, names and prices are placeholders.",
    groups: { letter: "Tees, tanks, hoodies and jackets", number: "Pants and shorts", sock: "Socks" },
    sorts: {
      priceAsc: "Price: low to high", priceDesc: "Price: high to low", az: "A - Z", za: "Z - A",
      newest: "Newest to oldest", oldest: "Oldest to newest", best: "Best sellers",
    },
  },
};

const SORTS: Sort[] = ["priceAsc", "priceDesc", "az", "za", "newest", "oldest", "best"];
const GROUPS = ["letter", "number", "sock"] as const; // boné e bolsa têm tamanho único

const COMPARE: Record<Exclude<Sort, "az" | "za">, (a: Piece, b: Piece) => number> = {
  best: (a, b) => b.sold - a.sold,
  priceAsc: (a, b) => a.price - b.price,
  priceDesc: (a, b) => b.price - a.price,
  newest: (a, b) => b.drop - a.drop || b.id - a.id,
  oldest: (a, b) => a.drop - b.drop || a.id - b.id,
};

/** O tamanho é guardado junto com o grupo, ex.: "number:42". */
const sizeKey = (group: SizeGroup, size: string) => `${group}:${size}`;

function matches(piece: Piece, { types, sizes, min, max }: Filters) {
  const { group } = TYPES[piece.type];
  // Um tamanho só restringe as peças do mesmo grupo: "G" não esconde as calças escolhidas.
  const wanted = sizes.filter((key) => key.startsWith(`${group}:`));
  // Sem tipo marcado, escolher um tamanho mostra só o grupo daquele tamanho.
  const otherGroup = types.length === 0 && sizes.length > 0 && wanted.length === 0;
  return (
    (types.length === 0 || types.includes(piece.type)) &&
    !otherGroup &&
    (wanted.length === 0 || piece.sizes.some((size) => wanted.includes(sizeKey(group, size)))) &&
    (min === null || piece.price >= min) &&
    (max === null || piece.price <= max)
  );
}

const toNumber = (value: string) => {
  const number = Number(value.replace(",", "."));
  return value.trim() && Number.isFinite(number) ? number : null;
};

export function PiecesCatalog({ locale }: { locale: Locale }) {
  const text = TEXT[locale];
  const [sort, setSort] = useState<Sort>("best");
  const [filters, setFilters] = useState<Filters>(EMPTY);
  const [price, setPrice] = useState({ min: "", max: "" });
  const [open, setOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  // Carrossel: página atual, a que está saindo e o sentido do movimento.
  const [nav, setNav] = useState({ page: 0, prev: null as number | null, dir: 1, key: "" });
  const lastMove = useRef(0);
  const [moving, setMoving] = useState(false); // desliga o hover durante a troca

  const money = new Intl.NumberFormat(locale === "pt" ? "pt-BR" : "en-US", { style: "currency", currency: "BRL" });
  const name = (piece: Piece) => `${TYPES[piece.type][locale]} ${text.model} ${piece.model}`;

  const list = PIECES.filter((piece) => matches(piece, filters)).sort((a, b) =>
    sort === "az" ? name(a).localeCompare(name(b), locale) : sort === "za" ? name(b).localeCompare(name(a), locale) : COMPARE[sort](a, b),
  );
  const count = `${list.length} ${list.length === 1 ? text.piece : text.pieces}`;
  const listKey = list.map((piece) => piece.id).join();
  const total = Math.ceil(list.length / PER_PAGE);
  // Mudou o filtro ou a ordem: volta para o primeiro slide.
  const fresh = nav.key !== listKey;
  const page = fresh ? 0 : nav.page;
  const prev = fresh ? null : nav.prev;

  const go = (dir: number) => {
    const now = performance.now();
    if (total < 2 || now - lastMove.current < DURATION) return;
    lastMove.current = now;
    setMoving(true);
    window.setTimeout(() => setMoving(false), DURATION);
    // Carrossel sem fim: depois do último vem o primeiro (e vice-versa).
    setNav({ page: (page + dir + total) % total, prev: page, dir, key: listKey });
  };

  // Grupos de tamanho que fazem sentido para os tipos marcados.
  const selectedTypes = filters.types.length ? filters.types : (Object.keys(TYPES) as PieceType[]);
  const groups = GROUPS.filter((group) => selectedTypes.some((type) => TYPES[type].group === group));

  const toggleType = (type: PieceType) =>
    setFilters((current) => {
      const types = current.types.includes(type) ? current.types.filter((t) => t !== type) : [...current.types, type];
      // Descarta tamanhos de grupos que deixaram de aparecer.
      const sizes = current.sizes.filter((key) => !types.length || types.some((t) => key.startsWith(`${TYPES[t].group}:`)));
      return { ...current, types, sizes };
    });

  const toggleSize = (key: string) =>
    setFilters((current) => ({
      ...current,
      sizes: current.sizes.includes(key) ? current.sizes.filter((s) => s !== key) : [...current.sizes, key],
    }));

  const clear = () => {
    setFilters(EMPTY);
    setPrice({ min: "", max: "" });
  };

  // Painel de filtro: usa as cores do tema atual e trava a rolagem do fundo.
  useEffect(() => {
    const dialog = dialogRef.current!;
    if (!open) return;
    const body = getComputedStyle(document.body);
    if (body.backgroundColor !== "rgba(0, 0, 0, 0)") dialog.style.backgroundColor = body.backgroundColor;
    dialog.style.color = body.color;
    dialog.showModal();
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = previous;
      dialog.close();
    };
  }, [open]);

  // Sem rolagem normal nesta página.
  useEffect(() => {
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = previous;
    };
  }, []);

  // Roda, touchpad, dedo e setas viram "próximo" e "anterior".
  const goRef = useRef(go);
  useEffect(() => {
    goRef.current = go;
  });

  useEffect(() => {
    if (open) return; // com o filtro aberto, o scroll é do painel
    let lastWheel = 0;
    let lastDelta = 0;
    let start: { x: number; y: number } | null = null;

    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey) return; // zoom
      event.preventDefault();
      const main = Math.abs(event.deltaY) > Math.abs(event.deltaX) ? event.deltaY : event.deltaX;
      const delta = Math.abs(main);
      const now = performance.now();
      // A inércia do touchpad continua mandando eventos: só conta um gesto novo.
      const newGesture = now - lastWheel > 180 || delta > lastDelta * 1.5 + 4;
      lastWheel = now;
      lastDelta = delta;
      if (newGesture && delta > 4) goRef.current(Math.sign(main));
    };
    const onKey = (event: KeyboardEvent) => {
      if ((event.target as HTMLElement).closest("input, textarea, select")) return;
      if (["ArrowRight", "ArrowDown", "PageDown"].includes(event.key)) goRef.current(1);
      else if (["ArrowLeft", "ArrowUp", "PageUp"].includes(event.key)) goRef.current(-1);
      else return;
      event.preventDefault();
    };
    const onTouchStart = (event: TouchEvent) => {
      start = { x: event.touches[0].clientX, y: event.touches[0].clientY };
    };
    const onTouchEnd = (event: TouchEvent) => {
      if (!start) return;
      const dx = start.x - event.changedTouches[0].clientX;
      const dy = start.y - event.changedTouches[0].clientY;
      start = null;
      const distance = Math.abs(dx) > Math.abs(dy) ? dx : dy;
      if (Math.abs(distance) > 50) goRef.current(Math.sign(distance));
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKey);
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchend", onTouchEnd);
    };
  }, [open]);

  const option = (type: "radio" | "checkbox", label: string, checked: boolean, onChange: () => void, total?: number) => (
    <label key={label} className={styles.option}>
      <input type={type} name={type === "radio" ? "sort" : undefined} checked={checked} onChange={onChange} />
      <span>
        {label} {total !== undefined && <small>({total})</small>}
      </span>
    </label>
  );

  return (
    <main className={styles.page}>
      <div className={styles.viewport} data-moving={moving}>
        {list.length === 0 && (
          <div className={styles.empty}>
            <p>{text.empty}</p>
            <button type="button" onClick={clear}>{text.clear}</button>
          </div>
        )}

        {[prev, page].map((index) => {
          if (index === null || !list.length) return null;
          const current = index === page;
          return (
            <ul
              key={`${listKey}-${index}`}
              className={styles.grid}
              data-role={current ? "enter" : "exit"}
              style={{ "--dir": nav.dir } as CSSProperties}
              inert={!current}
            >
              {list.slice(index * PER_PAGE, (index + 1) * PER_PAGE).map((piece) => (
                <li key={piece.id}>
            <article className={styles.card} data-sold-out={piece.soldOut}>
              {/* PLACEHOLDER: troque as duas faces por fotos reais (next/image). */}
              <div className={styles.photo}>
                {[text.front, text.back].map((side) => (
                  <div key={side} className={styles.face}>
                    <strong>PLACEHOLDER</strong>
                    <span>{side}</span>
                  </div>
                ))}
                <span className={styles.tag}>Drop {String(piece.drop).padStart(2, "0")}</span>
                {piece.soldOut && <span className={`${styles.tag} ${styles.soldOut}`}>{text.soldOut}</span>}
              </div>
              <h2>{name(piece)}</h2>
              <p>{money.format(piece.price)}</p>
              <p className={styles.sizes}>{piece.sizes.join(" · ")}</p>
            </article>
                </li>
              ))}
            </ul>
          );
        })}
      </div>

      <div className={styles.controls}>
        <button type="button" aria-label={text.previous} disabled={total < 2} onClick={() => go(-1)}>←</button>
        <span aria-live="polite">{total ? page + 1 : 0} / {total}</span>
        <button type="button" aria-label={text.next} disabled={total < 2} onClick={() => go(1)}>→</button>
        <button type="button" className={styles.open} aria-haspopup="dialog" onClick={() => setOpen(true)}>
          {text.filter}
          {filters.types.length + filters.sizes.length + (filters.min !== null || filters.max !== null ? 1 : 0) > 0 && " •"}
        </button>
      </div>
      <p className={styles.notice}>{text.notice}</p>

      <dialog
        ref={dialogRef}
        className={styles.panel}
        aria-label={text.filter}
        onClose={() => setOpen(false)}
        onClick={(event) => event.target === event.currentTarget && setOpen(false)}
      >
        <div className={styles.inside}>
          <header className={styles.panelHeader}>
            <span>{text.filter}</span>
            <button type="button" aria-label={text.close} onClick={() => setOpen(false)}>✕</button>
          </header>

          <div className={styles.panelBody}>
            <fieldset>
              <legend>{text.order}</legend>
              {SORTS.map((id) => option("radio", text.sorts[id], sort === id, () => setSort(id)))}
            </fieldset>

            <fieldset>
              <legend>{text.type}</legend>
              {(Object.keys(TYPES) as PieceType[]).map((type) =>
                option("checkbox", TYPES[type][locale], filters.types.includes(type), () => toggleType(type),
                  PIECES.filter((piece) => piece.type === type).length),
              )}
            </fieldset>

            {groups.length > 0 && (
              <fieldset>
                <legend>{text.size}</legend>
                {groups.map((group) => {
                  const inGroup = PIECES.filter((p) => TYPES[p.type].group === group && selectedTypes.includes(p.type));
                  const sizes = [...new Set(selectedTypes.filter((t) => TYPES[t].group === group).flatMap((t) => TYPES[t].sizes))];
                  // Mantém a ordem natural (PP antes de P).
                  const full = Object.values(TYPES).filter((t) => t.group === group).sort((a, b) => b.sizes.length - a.sizes.length)[0].sizes;
                  return (
                    <div key={group} role="group" aria-label={text.groups[group]}>
                      <p className={styles.groupName}>{text.groups[group]}</p>
                      {full.filter((size) => sizes.includes(size)).map((size) => (
                        <span key={size}>
                          {option("checkbox", size, filters.sizes.includes(sizeKey(group, size)), () => toggleSize(sizeKey(group, size)),
                            inGroup.filter((p) => p.sizes.includes(size)).length)}
                        </span>
                      ))}
                    </div>
                  );
                })}
              </fieldset>
            )}

            <fieldset>
              <legend>{text.price}</legend>
              <form
                className={styles.price}
                onSubmit={(event) => {
                  event.preventDefault();
                  setFilters((current) => ({ ...current, min: toNumber(price.min), max: toNumber(price.max) }));
                }}
              >
                {(["min", "max"] as const).map((key) => (
                  <label key={key}>
                    {key === "min" ? text.from : text.to}
                    <input
                      inputMode="decimal"
                      placeholder={String(Math[key](...PIECES.map((p) => p.price)).toFixed(2))}
                      value={price[key]}
                      onChange={(event) => setPrice({ ...price, [key]: event.target.value })}
                    />
                  </label>
                ))}
                <button type="submit">{text.apply}</button>
              </form>
            </fieldset>
          </div>

          <footer className={styles.panelFooter}>
            <button type="button" onClick={clear}>{text.clear}</button>
            <button type="button" className={styles.primary} onClick={() => setOpen(false)}>
              {text.show} {count}
            </button>
          </footer>
        </div>
      </dialog>
    </main>
  );
}