"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { Chapter } from "./chapter";
import { LanguagePicker } from "@/components/ui/language-picker/language-picker";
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
  const t = useTranslations("App");

  return (
    <div className="book-page">
      <div className={styles.notice}>
        <Chapter variant="journal" account={false} />
        <section className="book-sheet">
          <h1>{title}</h1>
          <p>{children}</p>
          {retry && (
            <button className="book-action" onClick={retry}>
              {t("tryAgain")}
            </button>
          )}
          <Link href="/">{t("backHome")}</Link>
          <div className={styles.language}>
            <LanguagePicker />
          </div>
        </section>
      </div>
    </div>
  );
}
