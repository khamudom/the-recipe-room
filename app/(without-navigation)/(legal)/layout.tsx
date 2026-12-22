import Link from "next/link";
import { LegalLinks } from "@/components/ui/legal-links/legal-links";
import styles from "./legal.module.css";

export default function LegalLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`book-page ${styles.page}`}>
      <div className={styles.content}>
        <header className={styles.header}>
          <Link href="/">← The Recipe Room</Link>
        </header>
        <article className={`book-sheet ${styles.sheet}`}>
          {children}
        </article>
        <footer className={styles.footer}>
          <LegalLinks />
        </footer>
      </div>
    </div>
  );
}
