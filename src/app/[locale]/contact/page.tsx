import { notFound } from "next/navigation";
import { hasLocale } from "@/lib/i18n";
import { ContactForm } from "@/components/contact-form";

export default async function ContactPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(locale)) notFound();

  return <ContactForm locale={locale} />;
}