import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { LegalLinks } from "@/components/ui/legal-links/legal-links";
import { LanguagePicker } from "@/components/ui/language-picker/language-picker";
import styles from "./legal.module.css";

export default async function LegalLayout({ children }: { children: React.ReactNode }) {
  const t = await getTranslations("App");

  return (
    <div className={`book-page ${styles.page}`}>
      <div className={styles.content}>
        <header className={styles.header}>
          <Link href="/">← {t("backToRecipeRoom")}</Link>
        </header>
        <article className={`book-sheet ${styles.sheet}`}>
          {children}
        </article>
        <footer className={styles.footer}>
          <LegalLinks />
          <div className={styles.language}>
            <LanguagePicker />
          </div>
        </footer>
      </div>
    </div>
  );
}
