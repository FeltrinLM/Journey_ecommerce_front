"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { ArrowRight, Check, Heart, Plus } from "lucide-react";
import { motion } from "framer-motion";
import type { Dictionary, Locale } from "@/lib/i18n";
import styles from "@/styles/storefront.module.css";

type Product = Dictionary["products"][number];
type Props = { content: Dictionary["collection"]; products: Product[]; locale: Locale; onAdd: (product: Product) => void };
type Filter = "all" | "tops" | "outerwear" | "accessories";

export function ProductGrid({ content, products, locale, onAdd }: Props) {
  const [filter, setFilter] = useState<Filter>("all");
  const [favorites, setFavorites] = useState<string[]>([]);
  const [addedId, setAddedId] = useState<string | null>(null);
  const filters: Filter[] = ["all", "tops", "outerwear", "accessories"];
  const visibleProducts = useMemo(() => products.filter((product) => filter === "all" || product.category === filter), [filter, products]);
  const price = new Intl.NumberFormat(locale === "pt" ? "pt-BR" : "en-US", { style: "currency", currency: locale === "pt" ? "BRL" : "USD", maximumFractionDigits: 0 });

  function addProduct(product: Product) {
    onAdd(product);
    setAddedId(product.id);
    window.setTimeout(() => setAddedId(null), 1200);
  }

  function toggleFavorite(id: string) {
    setFavorites((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  }

  return (
    <section className={styles.collection} id="collection" data-ui="collection">
      <div className={styles.collectionHeading} data-ui="collection-heading">
        <div><div className={styles.eyebrow}><span />{content.eyebrow}</div><h2>{content.title}<span>.</span></h2></div>
        <a className={styles.viewAll} href="#manifesto">{content.viewAll}<ArrowRight size={15} /></a>
      </div>
      <div className={styles.filters} data-ui="filters" role="group" aria-label={content.filterLabel}>
        {filters.map((item) => <button key={item} className={filter === item ? styles.filterActive : styles.filterButton} onClick={() => setFilter(item)} aria-pressed={filter === item}>{content.filters[item]}</button>)}
      </div>
      <div className={styles.productGrid} data-ui="product-grid">
        {visibleProducts.map((product, index) => (
          <motion.article className={styles.productCard} data-ui="product-card" key={product.id} initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.12 }} transition={{ duration: 0.45, delay: index * 0.07, ease: [0.22, 1, 0.36, 1] }}>
            <div className={styles.productImageWrap} data-ui="product-image">
              <Image src={product.image} alt={product.imageAlt} fill sizes="(max-width: 640px) 50vw, (max-width: 1000px) 33vw, 25vw" className={styles.productImage} />
              <span className={styles.productBadge} data-ui="product-badge">{product.badge}</span>
              <button className={`${styles.favoriteButton} ${favorites.includes(product.id) ? styles.favoriteActive : ""}`} data-ui="favorite-button" onClick={() => toggleFavorite(product.id)} aria-label={favorites.includes(product.id) ? content.unfavorite : content.favorite}>
                <Heart size={17} fill={favorites.includes(product.id) ? "currentColor" : "none"} />
              </button>
              <button className={styles.quickAdd} data-ui="quick-add" onClick={() => addProduct(product)}>{addedId === product.id ? <><Check size={15} />{content.added}</> : <><Plus size={15} />{content.add}</>}</button>
            </div>
            <div className={styles.productDetails} data-ui="product-details">
              <div className={styles.productText}><span className={styles.productCategory}>{product.categoryLabel}</span><h3>{product.name}</h3></div>
              <div className={styles.productPrices}>{product.originalPrice && <span aria-label={content.previousPrice}>{price.format(product.originalPrice)}</span>}<strong>{price.format(product.price)}</strong></div>
            </div>
          </motion.article>
        ))}
      </div>
    </section>
  );
}
