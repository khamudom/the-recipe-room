import Link from "next/link";
import { useTranslations } from "next-intl";
import { LEGAL_PAGES } from "@/lib/legal-pages";
import styles from "./legal-links.module.css";

export function LegalLinks() {
  const t = useTranslations("LegalLinks");
  const labels = {
    "/privacy": t("privacy"),
    "/terms": t("terms"),
    "/data-deletion": t("deletion"),
  };

  return (
    <nav aria-label={t("label")} className={styles.links}>
      {LEGAL_PAGES.map(({ href }) => (
        <Link key={href} href={href}>{labels[href]}</Link>
      ))}
    </nav>
  );
}
