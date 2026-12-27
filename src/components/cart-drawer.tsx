"use client";

import { AnimatePresence, motion } from "framer-motion";
import Image from "next/image";
import { Minus, Plus, ShoppingBag, X } from "lucide-react";
import type { Dictionary, Locale } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import styles from "@/styles/storefront.module.css";

type Product = Dictionary["products"][number];
type CartLine = { product: Product; quantity: number };
type Props = { open: boolean; lines: CartLine[]; locale: Locale; copy: Dictionary["cart"]; onClose: () => void; onQuantity: (id: string, amount: number) => void };

export function CartDrawer({ open, lines, locale, copy, onClose, onQuantity }: Props) {
  const currency = locale === "pt" ? "BRL" : "USD";
  const amount = new Intl.NumberFormat(locale === "pt" ? "pt-BR" : "en-US", { style: "currency", currency, maximumFractionDigits: 0 });
  const subtotal = lines.reduce((total, line) => total + line.product.price * line.quantity, 0);
  const threshold = locale === "pt" ? 250 : 100;
  const remaining = Math.max(0, threshold - subtotal);

  return (
    <AnimatePresence>
      {open && <>
        <motion.button className={styles.drawerBackdrop} aria-label={copy.close} onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
        <motion.aside className={styles.cartDrawer} role="dialog" aria-modal="true" aria-label={copy.title} initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}>
          <div className={styles.drawerHeader}><h2>{copy.title}<span> ({lines.reduce((sum, line) => sum + line.quantity, 0)})</span></h2><button className={styles.utilityButton} onClick={onClose} aria-label={copy.close}><X size={19} /></button></div>
          {remaining > 0 ? <div className={styles.shippingNote}>{copy.shippingThreshold.replace("{amount}", amount.format(remaining))}<div className={styles.shippingTrack}><span style={{ width: `${Math.min(100, (subtotal / threshold) * 100)}%` }} /></div></div> : <div className={styles.shippingUnlocked}>{copy.shippingUnlocked}</div>}
          {lines.length === 0 ? <div className={styles.emptyCart}><ShoppingBag size={26} /><h3>{copy.emptyTitle}</h3><p>{copy.emptyBody}</p><Button variant="outline" onClick={onClose}>{copy.keepShopping}</Button></div> : <>
            <div className={styles.cartItems}>{lines.map(({ product, quantity }) => <article className={styles.cartLine} key={product.id}>
              <Image src={product.image} alt={product.imageAlt} width={92} height={116} unoptimized />
              <div className={styles.cartProduct}><span>{product.categoryLabel}</span><h3>{product.name}</h3><strong>{amount.format(product.price)}</strong><div className={styles.quantityControl}>
                <button onClick={() => onQuantity(product.id, -1)} aria-label={copy.decrease}><Minus size={13} /></button><span>{quantity}</span><button onClick={() => onQuantity(product.id, 1)} aria-label={copy.increase}><Plus size={13} /></button>
              </div></div>
            </article>)}</div>
            <div className={styles.drawerFooter}><div><span>{copy.subtotal}</span><strong>{amount.format(subtotal)}</strong></div><Button className={styles.checkoutButton}>{copy.checkout}<span>↗</span></Button></div>
          </>}
        </motion.aside>
      </>}
    </AnimatePresence>
  );
}
