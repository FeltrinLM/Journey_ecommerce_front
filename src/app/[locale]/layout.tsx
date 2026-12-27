import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "@/lib/i18n";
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

  return (
    <html lang={locale === "pt" ? "pt-BR" : "en"} data-scroll-behavior="smooth" suppressHydrationWarning>
      <body>
        <ThemeInitializer />
        {children}
      </body>
    </html>
  );
}
