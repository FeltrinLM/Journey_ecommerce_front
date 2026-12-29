import { notFound } from "next/navigation";
import { hasLocale } from "@/lib/i18n";
import { PiecesCatalog } from "@/components/pieces-catalog";

export default async function PiecesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(locale)) notFound();

  return <PiecesCatalog locale={locale} />;
}