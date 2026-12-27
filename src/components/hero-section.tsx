"use client";

import Image from "next/image";
import { ArrowDown, ArrowRight } from "lucide-react";
import { motion } from "framer-motion";
import type { Dictionary } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import styles from "@/styles/storefront.module.css";

type Props = { content: Dictionary["hero"] };

export function HeroSection({ content }: Props) {
  return (
    <section className={styles.hero} id="top" data-ui="hero">
      <motion.div className={styles.heroCopy} data-ui="hero-copy" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}>
        <div className={styles.eyebrow}><span />{content.eyebrow}</div>
        <h1>{content.titleLineOne}<br /><span>{content.titleLineTwo}</span></h1>
        <p>{content.description}</p>
        <Button asChild className={styles.heroCta}><a href="#collection">{content.cta}<ArrowRight size={17} /></a></Button>
        <div className={styles.heroFootnote}><span className={styles.crossMark}>✳</span>{content.sideNote}</div>
      </motion.div>
      <motion.div className={styles.heroVisual} data-ui="hero-visual" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.8, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}>
        <Image src="https://images.unsplash.com/photo-1523398002811-999ca8dec234?auto=format&fit=crop&w=1400&q=90" alt={content.imageAlt} fill priority sizes="(max-width: 720px) 100vw, 52vw" className={styles.heroImage} />
        <div className={styles.imageIndex}>{content.index}</div>
        <div className={styles.imageCaption}>{content.lookbook}<ArrowDown size={15} /></div>
        <div className={styles.stamp}>J<br /><span>STUDIO</span></div>
      </motion.div>
      <a href="#collection" className={styles.scrollCue} data-ui="scroll-cue" aria-label={content.scrollLabel}><span>{content.scrollLabel}</span><ArrowDown size={14} /></a>
    </section>
  );
}
