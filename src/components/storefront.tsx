import type { Dictionary, Locale } from "@/lib/i18n";

type Props = { locale: Locale; dictionary: Dictionary };

/**
 * Tela inicial (novo drop). O header agora vem do layout; as seções da loja
 * podem ser montadas aqui conforme a página evoluir.
 */
export function Storefront({ locale }: Props) {
  return <main data-storefront lang={locale === "pt" ? "pt-BR" : "en"} />;
}