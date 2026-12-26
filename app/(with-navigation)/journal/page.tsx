"use client";

import { LoadingSpinner } from "@/components/ui/loading-spinner/loading-spinner";
import { useState } from "react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { BookOpenText, Feather, CookingPot } from "lucide-react";
import { Chapter } from "@/components/features/cookbook/chapter";
import { Sprig } from "@/components/features/cookbook/masthead";
import { RecipeNotes } from "@/components/features/cookbook/recipe-notes";
import { useAuth } from "@/lib/auth-context";
import organizer from "@/components/features/cookbook/organizer.module.css";
import styles from "@/components/features/cookbook/recipe-notes.module.css";

export default function Journal() {
  const t = useTranslations("RecipeNotes");
  const { user, loading } = useAuth();
  const [cooking, setCooking] = useState(false);
  return (
    <div className="book-page">
      <div className="book-width">
        <Chapter variant="journal" />
        <div className={"book-sheet " + organizer.page}>
          <header>
            <BookOpenText aria-hidden />
            <h1>{t("myRecipeJournal")}</h1>
            <Sprig />
          </header>
          {loading ? (
            <LoadingSpinner label={t("openingCookbook")} />
          ) : !user ? (
            <Link href="/auth/signin" className="book-action">
              {t("signIn")}
            </Link>
          ) : (
            <>
              <p className={styles.intro}>
                {t("intro")}
              </p>
              <div
                role="group"
                aria-label={t("journalSection")}
                className={styles.switcher}
              >
                <button
                  aria-pressed={!cooking}
                  onClick={() => setCooking(false)}
                >
                  <Feather size={18} />
                  {t("recipeNotes")}
                </button>
                <button aria-pressed={cooking} onClick={() => setCooking(true)}>
                  <CookingPot size={18} />
                  {t("cookingNotes")}
                </button>
              </div>
              <RecipeNotes key={user.id + String(cooking)} cooking={cooking} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
