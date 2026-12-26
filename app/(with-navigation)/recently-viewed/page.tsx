"use client";

import { LoadingSpinner } from "@/components/ui/loading-spinner/loading-spinner";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Clock } from "lucide-react";
import { Chapter } from "@/components/features/cookbook/chapter";
import { RecentlyViewed } from "@/components/features/cookbook/recently-viewed";
import { Sprig } from "@/components/features/cookbook/masthead";
import styles from "@/components/features/cookbook/organizer.module.css";
import { useAuth } from "@/lib/auth-context";

export default function RecentlyViewedPage() {
  const t = useTranslations("RecentlyViewed");
  const { user, loading } = useAuth();
  return (
    <div className="book-page">
      <div className="book-width">
        <Chapter variant="journal" />
        <div className={"book-sheet " + styles.page}>
          <header>
            <Clock aria-hidden />
            <h1>{t("title")}</h1>
            <Sprig />
          </header>
          {loading ? (
            <LoadingSpinner label={t("openingCookbook")} />
          ) : user ? (
            <RecentlyViewed key={user.id} owner={user.id} />
          ) : (
            <Link className="book-action" href="/auth/signin">
              {t("signIn")}
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
