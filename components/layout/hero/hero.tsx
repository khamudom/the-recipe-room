"use client";

import { useTranslations } from "next-intl";
import styles from "./hero.module.css";

interface HeroProps {
  title?: string;
  subtitle?: string;
}

export function HeroSection({
  title,
  subtitle,
}: HeroProps) {
  const t = useTranslations("SharedLayout");

  return (
    <div className={styles.hero}>
      <div className={styles.titleSection}>
        <h1 className={`${styles.mainTitle} page-header`}>
          {title ?? t("heroTitle")}
        </h1>
      </div>
      <p className={styles.subtitle}>{subtitle ?? t("heroSubtitle")}</p>
    </div>
  );
}
