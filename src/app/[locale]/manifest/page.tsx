import { notFound } from "next/navigation";
import { hasLocale } from "@/lib/i18n";
import { ManifestSlides } from "@/components/manifest-slides";

const CONTENT = {
  pt: {
    eyebrow: "Manifesto · Desde 2023",
    title: ["Não é só roupa.", "É vivência."],
    intro:
      "A Journey Brasil nasceu em 2023, de olho em quem vive o streetwear. Estampa com presença, qualidade no detalhe e uma identidade que não segue o resto da cena.",
    pillars: [
      { title: "Estampa", text: "É a nossa voz. Cada arte carrega lifestyle, rua e o que a gente vive." },
      { title: "Qualidade", text: "Peça boa é a que aguenta a caminhada com você." },
      { title: "Identidade", text: "A gente não entrou na cena pra ser mais uma." },
    ],
    dropTitle: "Passou, não volta.",
    dropText: "Cada drop é único e exclusivo. Quando acaba, acabou: as peças não voltam mais.",
    closing: "Viva essa cena. Pertença a ela.",
    photos: { hero: "Foto de campanha", detail: "Detalhe da estampa", street: "Pessoas usando a marca na rua" },
  },
  en: {
    eyebrow: "Manifesto · Since 2023",
    title: ["More than clothing.", "It's lived."],
    intro:
      "Journey Brasil was born in 2023 for people who live streetwear. Bold prints, quality in the details and an identity that doesn't follow the rest of the scene.",
    pillars: [
      { title: "Prints", text: "They are our voice. Every artwork carries lifestyle, the street and what we live." },
      { title: "Quality", text: "A good piece is one that keeps up with your journey." },
      { title: "Identity", text: "We didn't join the scene to be just another brand." },
    ],
    dropTitle: "Once it's gone, it's gone.",
    dropText: "Every drop is unique and exclusive. When it sells out, that's it: the pieces never come back.",
    closing: "Live the scene. Belong to it.",
    photos: { hero: "Campaign photo", detail: "Print close-up", street: "People wearing the brand on the street" },
  },
};

export default async function ManifestPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(locale)) notFound();

  return <ManifestSlides content={CONTENT[locale]} />;
}