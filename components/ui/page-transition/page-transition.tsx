"use client";

import { ReactNode } from "react";
import { usePageTransition } from "@/hooks/use-page-transition";
import styles from "./page-transition.module.css";

export function PageTransition({ children }: { children: ReactNode }) {
  const { content, hold } = usePageTransition();

  return (
    <div className={styles.pageContainer}>
      <div ref={hold} className={styles.hold} aria-hidden="true" />
      <div ref={content} className={styles.pageContent}>
        {children}
      </div>
    </div>
  );
}
