import { notFound } from "next/navigation";
import { getDictionary, hasLocale } from "@/lib/i18n";

const SECTIONS = ["story", "contact", "pieces"] as const;

export function generateStaticParams() {
  return SECTIONS.map((section) => ({ section }));
}

export default async function SectionPage({ params }: { params: Promise<{ locale: string; section: string }> }) {
  const { locale, section } = await params;
  const page = SECTIONS.find((item) => item === section);
  if (!hasLocale(locale) || !page) notFound();

  const dictionary = await getDictionary(locale);

  return (
    // 328px = duas vezes o espaço do header, para o título cair no meio da tela.
    <main style={{ minHeight: "calc(100svh - 328px)", display: "grid", placeItems: "center", textAlign: "center" }}>
      <h1>{dictionary.navigation[page]}</h1>
    </main>
  );
}