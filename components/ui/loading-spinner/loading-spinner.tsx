"use client";

import dynamic from "next/dynamic";
import React, { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { lottieCache, LottieAnimationData } from "@/lib/lottie-cache";
import styles from "./loading-spinner.module.css";

const Lottie = dynamic(() => import("lottie-react"), { ssr: false });

interface LoadingSpinnerProps {
  size?: "small" | "medium" | "large";
  label?: string;
  centered?: boolean;
  animationPath?: string;
}

export function LoadingSpinner({
  size = "medium",
  label,
  centered = true,
  animationPath = "/assets/lottie/Animation - 1751255045745.json",
}: LoadingSpinnerProps) {
  const t = useTranslations("Common");
  const accessibleLabel = label ?? t("loading");
  const [animationData, setAnimationData] =
    useState<LottieAnimationData | null>(null);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (reduced) return;
    let active = true;
    const cached = lottieCache.getCachedAnimation(animationPath);
    setAnimationData(cached ?? null);
    if (!cached) {
      lottieCache.preloadAnimation(animationPath).then(
        (data) => {
          if (active) setAnimationData(data);
        },
        () => console.warn("Failed to load Lottie animation"),
      );
    }
    return () => {
      active = false;
    };
  }, [animationPath, reduced]);

  return (
    <div
      role="status"
      aria-label={accessibleLabel}
      className={`${styles.container} ${centered ? styles.centered : ""}`}
    >
      <div aria-hidden="true" className={`${styles.spinnerContainer} ${styles[size]}`}>
        {reduced ? (
          <span className={styles.dots} />
        ) : animationData ? (
          <Lottie
            animationData={animationData}
            loop
            autoplay
            className={styles.animation}
          />
        ) : (
          <div className={styles.fallbackSpinner} />
        )}
      </div>
    </div>
  );
}
