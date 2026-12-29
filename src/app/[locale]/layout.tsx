import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDictionary, hasLocale } from "@/lib/i18n";
import { ScrollHeader } from "@/components/scroll-header";
import { ThemeInitializer } from "@/components/theme-initializer";
import "../globals.css";

export const metadata: Metadata = {
  title: "JOURNEY — Streetwear for the city in motion",
  description: "Independent streetwear. Made to move, built to last.",
};

export function generateStaticParams() {
  return [{ locale: "pt" }, { locale: "en" }];
}

export default async function LocaleLayout({
  children,
  params,
}: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(locale)) notFound();
  const dictionary = await getDictionary(locale);

  return (
    <html lang={locale === "pt" ? "pt-BR" : "en"} data-scroll-behavior="smooth" suppressHydrationWarning>
      <body>
        <ThemeInitializer />
        {/* O header fica no layout para não ser recriado ao trocar de página. */}
        <ScrollHeader locale={locale} dictionary={dictionary} />
        {children}
      </body>
    </html>
  );
}