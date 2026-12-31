/**
 * TUDO O QUE MUDA A CADA DROP ESTÁ AQUI.
 * Coloque os arquivos em `public/drop/` e preencha o `src` (ex.: "/drop/filme.mp4").
 * Enquanto o `src` estiver vazio, aparece um PLACEHOLDER no lugar.
 * Nomes, preços e textos abaixo são inventados.
 */
export type Media = { src: string; alt: string; video?: boolean };

/** As peças do drop. */
const PRODUCTS = {
  polo: { pt: "Polo do drop", en: "Drop polo", price: 139.9, sizes: ["P", "M", "G", "GG"] },
  tee: { pt: "Camiseta do drop", en: "Drop tee", price: 99.9, sizes: ["P", "M", "G", "GG"] },
  pants: { pt: "Calça do drop", en: "Drop pants", price: 179.9, sizes: ["40", "42", "44", "46"] },
  sweats: { pt: "Calça de moletom", en: "Drop sweatpants", price: 169.9, sizes: ["P", "M", "G", "GG"] },
};

/**
 * Marca uma peça sobre a foto. `area` é o contorno numa grade de 140 x 250
 * (pontos "x,y" separados por espaço). `tone` só pinta o manequim de placeholder.
 */
const wear = (id: keyof typeof PRODUCTS, tone: string, area: string) => ({ id, tone, area, ...PRODUCTS[id] });

export const DROP = {
  number: "04",
  /** Peças mostradas no fim da página. */
  products: Object.values(PRODUCTS),

  name: { pt: "Nome do drop", en: "Drop name" },
  tagline: { pt: "Frase da campanha deste drop.", en: "This drop's campaign line." },

  /** Vídeo principal (MP4, sem depender de som). */
  film: { src: "", alt: "Filme da campanha", video: true } as Media,

  /**
   * O trio de modelos. A foto deve ser PNG/WebP SEM FUNDO, na proporção 14:25
   * (ex.: 1120 x 2000), com os pés encostados embaixo. Sem `src`, aparece o manequim
   * na pose `pose`. Ao colocar uma foto, refaça o contorno (`area`) de cada peça.
   */
  looks: [
    {
      src: "",
      pose: "tug" as const,
      pieces: [
        wear("polo", "#e9e6df", "60,42 70,47 82,43 96,52 102,76 90,80 87,68 89,122 72,126 52,123 53,72 47,84 35,79 44,52"),
        wear("pants", "#1d1d20", "53,123 72,126 89,122 93,160 97,230 81,233 73,170 70,152 62,192 56,234 40,231 47,175 50,148"),
      ],
    },
    {
      src: "",
      pose: "wide" as const,
      pieces: [
        wear("tee", "#e9e6df", "60,39 69,43 78,39 95,48 104,74 91,79 87,66 89,116 51,117 52,66 48,79 35,74 44,48"),
        wear("sweats", "#a7a7aa", "51,117 89,116 96,155 112,229 90,235 73,166 70,152 67,166 50,235 28,229 44,155"),
      ],
    },
    {
      src: "",
      pose: "seated" as const,
      pieces: [
        wear("polo", "#e9e6df", "66,76 77,81 88,73 104,84 113,108 101,114 96,101 99,146 65,154 59,116 52,126 40,116 52,89"),
        wear("pants", "#1d1d20", "65,154 99,146 103,163 80,177 73,198 67,231 51,229 55,188 62,172 50,186 39,229 23,224 34,176 48,158"),
      ],
    },
  ],
};