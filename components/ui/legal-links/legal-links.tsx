import Link from "next/link";
import { LEGAL_PAGES } from "@/lib/legal-pages";
import styles from "./legal-links.module.css";

export function LegalLinks() {
  return (
    <nav aria-label="Legal and privacy" className={styles.links}>
      {LEGAL_PAGES.map(({ href, label }) => (
        <Link key={href} href={href}>{label}</Link>
      ))}
    </nav>
  );
}
