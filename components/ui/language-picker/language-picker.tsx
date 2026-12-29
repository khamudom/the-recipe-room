"use client";

import { useTransition, type ChangeEvent } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { ChevronDown, Languages } from "lucide-react";
import {
  isAppLocale,
  localeCookie,
  type AppLocale,
} from "@/i18n/config";
import styles from "./language-picker.module.css";

const cookieMaxAge = 60 * 60 * 24 * 365;

export function LanguagePicker() {
  const locale = useLocale() as AppLocale;
  const t = useTranslations("Language");
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const changeLanguage = (event: ChangeEvent<HTMLSelectElement>) => {
    const nextLocale = event.target.value;
    if (!isAppLocale(nextLocale) || nextLocale === locale) return;

    document.cookie = `${localeCookie}=${nextLocale};path=/;max-age=${cookieMaxAge};samesite=lax`;
    document.documentElement.lang = nextLocale;
    startTransition(() => router.refresh());
  };

  return (
    <label className={styles.picker}>
      <Languages size={19} aria-hidden="true" />
      <span>{t("label")}</span>
      <select
        aria-label={t("label")}
        value={locale}
        onChange={changeLanguage}
        disabled={isPending}
      >
        <option value="en">{t("english")}</option>
        <option value="es">{t("spanish")}</option>
      </select>
      <ChevronDown className={styles.chevron} size={16} aria-hidden="true" />
    </label>
  );
}
