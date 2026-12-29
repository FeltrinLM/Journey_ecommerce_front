/**
 * DADOS DE MENTIRA (placeholders): nomes, preços, drops, estoque e vendas são inventados.
 * Troque `PIECES` pelos produtos reais, mantendo o formato de `Piece`.
 */

export type SizeGroup = "letter" | "number" | "sock" | "one";

const LETTERS = ["PP", "P", "M", "G", "GG", "XG"];
const NUMBERS = ["38", "40", "42", "44", "46", "48", "50"];

/** Para criar um tipo novo, basta acrescentar uma linha aqui. */
export const TYPES = {
  tee: { pt: "Camiseta", en: "T-shirt", group: "letter", sizes: LETTERS, price: 89.9 },
  tank: { pt: "Regata", en: "Tank top", group: "letter", sizes: LETTERS.slice(1, 5), price: 69.9 },
  hoodie: { pt: "Moletom", en: "Hoodie", group: "letter", sizes: LETTERS.slice(1), price: 189.9 },
  jacket: { pt: "Jaqueta", en: "Jacket", group: "letter", sizes: LETTERS.slice(1, 5), price: 229.9 },
  pants: { pt: "Calça", en: "Pants", group: "number", sizes: NUMBERS, price: 169.9 },
  shorts: { pt: "Bermuda", en: "Shorts", group: "number", sizes: NUMBERS.slice(0, 6), price: 109.9 },
  cap: { pt: "Boné", en: "Cap", group: "one", sizes: ["Único"], price: 79.9 },
  socks: { pt: "Meia", en: "Socks", group: "sock", sizes: ["34-38", "39-43"], price: 30.9 },
  bag: { pt: "Bolsa", en: "Bag", group: "one", sizes: ["Único"], price: 99.9 },
} satisfies Record<string, { pt: string; en: string; group: SizeGroup; sizes: string[]; price: number }>;

export type PieceType = keyof typeof TYPES;

export type Piece = {
  id: number;
  type: PieceType;
  model: string;
  price: number;
  sizes: string[];
  drop: number; // maior = mais novo
  sold: number; // usado em "Mais vendidos"
  soldOut: boolean;
};

const ORDER: PieceType[] = ["tee", "hoodie", "pants", "tee", "cap", "shorts", "tee", "jacket", "socks", "tank", "bag", "pants"];

export const PIECES: Piece[] = Array.from({ length: 48 }, (_, i) => {
  const type = ORDER[i % ORDER.length];
  const { sizes, price } = TYPES[type];
  const drop = 4 - Math.floor(i / 12);
  return {
    id: i + 1,
    type,
    model: String(i + 1).padStart(2, "0"),
    price: price + (i % 3) * 10,
    sizes: sizes.length > 2 && i % 4 === 0 ? sizes.slice(0, -1) : sizes,
    drop,
    sold: (i * 37) % 101,
    soldOut: drop < 4,
  };
});