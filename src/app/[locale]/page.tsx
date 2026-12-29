/** Páginas "História", "Contato" e "Peças", ainda vazias. */
export const dynamicParams = false;

export function generateStaticParams() {
  return [{ section: "story" }, { section: "contact" }, { section: "pieces" }];
}

export default function SectionPage() {
  return <main />;
}