import { LegalLinks } from "@/components/ui/legal-links/legal-links";
import { LanguagePicker } from "@/components/ui/language-picker/language-picker";
import styles from "./auth.module.css";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className={`book-page ${styles.auth}`}>
      <div className={styles.cover}>
        <div className="book-sheet">
          <div className={styles.language}>
            <LanguagePicker />
          </div>
          {children}
          <LegalLinks />
        </div>
      </div>
    </div>
  );
}
