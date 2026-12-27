import "server-only";

const dictionaries = {
  pt: () => import("@/messages/pt.json").then((module) => module.default),
  en: () => import("@/messages/en.json").then((module) => module.default),
};

export type Locale = keyof typeof dictionaries;
export type Product = {
  id: string;
  name: string;
  category: "tops" | "outerwear" | "bottoms" | "accessories";
  categoryLabel: string;
  price: number;
  originalPrice: number | null;
  badge: string;
  image: string;
  imageAlt: string;
};
export type Dictionary = {
  announcement: string;
  benefitsLabel: string;
  navigation: { newDrop: string; pieces: string; story: string; contact: string; cart: string; language: string; switchLanguage: string; ariaLabel: string; openMenu: string; closeMenu: string };
  theme: { switchToDark: string; switchToLight: string };
  hero: { eyebrow: string; titleLineOne: string; titleLineTwo: string; description: string; cta: string; sideNote: string; imageAlt: string; lookbook: string; index: string; scrollLabel: string };
  benefits: string[];
  collection: { eyebrow: string; title: string; viewAll: string; filterLabel: string; filters: { all: string; tops: string; outerwear: string; accessories: string }; add: string; added: string; favorite: string; unfavorite: string; previousPrice: string };
  products: Product[];
  cart: { title: string; close: string; emptyTitle: string; emptyBody: string; keepShopping: string; subtotal: string; shippingThreshold: string; shippingUnlocked: string; checkout: string; decrease: string; increase: string };
  story: { eyebrow: string; title: string; body: string; link: string; imageAlt: string };
  footer: { tagline: string; copyright: string };
};

export function hasLocale(locale: string): locale is Locale {
  return locale in dictionaries;
}

export async function getDictionary(locale: Locale): Promise<Dictionary> {
  return dictionaries[locale]() as Promise<Dictionary>;
}
