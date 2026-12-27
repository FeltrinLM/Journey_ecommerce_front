import { notFound } from "next/navigation";
import { Storefront } from "@/components/storefront";
import { getDictionary, hasLocale } from "@/lib/i18n";

export default async function LocalePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(locale)) notFound();

  const dictionary = await getDictionary(locale);
  return <Storefront locale={locale} dictionary={dictionary} />;
}
