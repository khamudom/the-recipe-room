import Link from "next/link";
import type { ReactNode } from "react";
import { Chapter } from "./chapter";
import styles from "./notice.module.css";

export function Notice({
  title,
  children,
  retry,
}: {
  title: string;
  children: ReactNode;
  retry?: () => void;
}) {
  return (
    <div className="book-page">
      <div className={styles.notice}>
        <Chapter variant="journal" account={false} />
        <section className="book-sheet">
          <h1>{title}</h1>
          <p>{children}</p>
          {retry && (
            <button className="book-action" onClick={retry}>
              Try Again
            </button>
          )}
          <Link href="/">Back to Home</Link>
        </section>
      </div>
    </div>
  );
}
