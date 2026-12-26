import { Notice } from "@/components/features/cookbook/notice";
import { getTranslations } from "next-intl/server";

export default async function NotFound() {
  const t = await getTranslations("App");

  return (
    <Notice title={t("notFoundTitle")}>{t("notFoundBody")}</Notice>
  );
}
