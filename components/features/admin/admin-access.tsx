"use client";

import type { ReactNode } from "react";
import { useAuth } from "@/lib/auth-context";
import { isRecipeAdministrator } from "@/lib/admin-access";
import { LoadingSpinner } from "@/components/ui/loading-spinner/loading-spinner";
import { Notice } from "@/components/features/cookbook/notice";
import { useTranslations } from "next-intl";

/** App Router layouts may be reused across navigation; also gate the live client session. */
export function AdminAccess({ children }: { children: ReactNode }) {
  const t = useTranslations("Admin");
  const { user, loading } = useAuth();
  if (loading) return <div className="book-page"><LoadingSpinner label={t("checkingAccess")} /></div>;
  if (!isRecipeAdministrator(user)) return <Notice title={t("unavailableTitle")}>{t("restricted")}</Notice>;
  return children;
}
