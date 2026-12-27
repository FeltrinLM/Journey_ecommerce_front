"use client";

import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { motion } from "framer-motion";
import type { Dictionary } from "@/lib/i18n";
import styles from "@/styles/storefront.module.css";

type Props = { content: Dictionary["story"] };

export function BrandStory({ content }: Props) {
  return (
    <section className={styles.story} id="manifesto" data-ui="story">
      <motion.div className={styles.storyVisual} data-ui="story-visual" initial={{ opacity: 0, x: -18 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ duration: 0.55 }}>
        <Image src="https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=1200&q=85" alt={content.imageAlt} fill sizes="(max-width: 720px) 100vw, 50vw" className={styles.storyImage} />
        <span className={styles.storyImageLabel}>JOURNEY / FIELD NOTES 001</span>
      </motion.div>
      <div className={styles.storyCopy} data-ui="story-copy">
        <div className={styles.eyebrow}><span />{content.eyebrow}</div>
        <h2>{content.title}</h2>
        <p>{content.body}</p>
        <a href="#top" className={styles.storyLink}>{content.link}<ArrowUpRight size={17} /></a>
      </div>
    </section>
  );
}
