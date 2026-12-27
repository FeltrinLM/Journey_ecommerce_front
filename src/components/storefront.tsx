import type { Dictionary, Locale } from "@/lib/i18n";
import { ScrollHeader } from "@/components/scroll-header";
import styles from "@/styles/storefront.module.css";

type Props = { locale: Locale; dictionary: Dictionary };

/**
 * Temporary brand-only page. The store sections remain available as isolated
 * components and can be composed here again as the page evolves.
 */
export function Storefront({ locale, dictionary }: Props) {
  return (
    <main className={styles.page} data-storefront lang={locale === "pt" ? "pt-BR" : "en"}>
      <ScrollHeader locale={locale} dictionary={dictionary} />
    </main>
  );
}
