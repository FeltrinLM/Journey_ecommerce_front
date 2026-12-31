import { notFound } from "next/navigation";
import { hasLocale } from "@/lib/i18n";
import { DropShowcase } from "@/components/drop-showcase";

export default async function NewDropPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(locale)) notFound();

  return <DropShowcase locale={locale} />;
}