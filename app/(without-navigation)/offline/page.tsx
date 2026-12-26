"use client";
import { Notice } from "@/components/features/cookbook/notice";
import { useTranslations } from "next-intl";

export default function OfflinePage() {
  const t = useTranslations("App");

  return (
    <Notice title={t("offlineTitle")} retry={() => window.location.reload()}>
      {t("offlineBody")}
    </Notice>
  );
}
