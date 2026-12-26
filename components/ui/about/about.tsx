"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import styles from "./about.module.css";
import { LegalLinks } from "../legal-links/legal-links";

export function About() {
  const t = useTranslations("About");

  return (
    <div className={styles.about}>
      <p className={styles.tagline}>{t("tagline")}</p>
      <p>{t("introduction")}</p>

      <h3>{t("collectionHeading")}</h3>
      <p>{t("collectionBody")}</p>

      <h3>{t("personalizeHeading")}</h3>
      <p>{t("personalizeBody")}</p>

      <h3>{t("rememberHeading")}</h3>
      <p>{t("rememberBody")}</p>

      <section className={styles.chef}>
        <Image
          src="/assets/cookbook/milo.webp"
          alt=""
          width={68}
          height={68}
        />
        <div>
          <h3>{t("chefHeading")}</h3>
          <p>{t("chefBody")}</p>
        </div>
      </section>
      <LegalLinks />
    </div>
  );
}
