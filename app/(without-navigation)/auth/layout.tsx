import { Chapter } from "@/components/features/cookbook/chapter";
import styles from "./auth.module.css";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className={`book-page ${styles.auth}`}>
      <div className={styles.cover}>
        <Chapter variant="journal" account={false} />
        <div className="book-sheet">{children}</div>
      </div>
    </div>
  );
}
