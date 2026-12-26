"use client";
import { Notice } from "@/components/features/cookbook/notice";
import { useTranslations } from "next-intl";

export default function ErrorPage({ reset }: { reset: () => void }) {
  const t = useTranslations("App");

  return (
    <Notice title={t("errorTitle")} retry={reset}>
      {t("errorBody")}
    </Notice>
  );
}
