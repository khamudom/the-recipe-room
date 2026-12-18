"use client";

import { ReactNode } from "react";
import { usePageTransition } from "@/hooks/use-page-transition";
import styles from "./page-transition.module.css";

export function PageTransition({ children }: { children: ReactNode }) {
  const content = usePageTransition();

  return (
    <div className={styles.pageContainer}>
      <div ref={content} className={styles.pageContent}>
        {children}
      </div>
    </div>
  );
}
