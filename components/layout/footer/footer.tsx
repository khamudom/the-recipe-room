"use client";

import { useTranslations } from "next-intl";
import styles from "./footer.module.css";

interface FooterProps {
  quote?: string;
}

export function Footer({ quote }: FooterProps) {
  const t = useTranslations("SharedLayout");

  return (
    <div className={styles.footer}>
      <div className={styles.footerLine}></div>
      <p className={styles.footerText}>{quote ?? t("footerQuote")}</p>
    </div>
  );
}
