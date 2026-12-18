"use client";

import { LoadingSpinner } from "@/components/ui/loading-spinner/loading-spinner";
import { useState } from "react";
import Link from "next/link";
import { BookOpenText, Feather, CookingPot } from "lucide-react";
import { Chapter } from "@/components/features/cookbook/chapter";
import { Sprig } from "@/components/features/cookbook/masthead";
import { RecipeNotes } from "@/components/features/cookbook/recipe-notes";
import { useAuth } from "@/lib/auth-context";
import organizer from "@/components/features/cookbook/organizer.module.css";
import styles from "@/components/features/cookbook/recipe-notes.module.css";

export default function Journal() {
  const { user, loading } = useAuth();
  const [cooking, setCooking] = useState(false);
  return (
    <div className="book-page">
      <div className="book-width">
        <Chapter variant="journal" />
        <div className={"book-sheet " + organizer.page}>
          <header>
            <BookOpenText aria-hidden />
            <h1>My Recipe Journal</h1>
            <Sprig />
          </header>
          {loading ? (
            <LoadingSpinner label="Opening your cookbook…" />
          ) : !user ? (
            <Link href="/auth/signin" className="book-action">
              Sign in to open your journal
            </Link>
          ) : (
            <>
              <p className={styles.intro}>
                Your private notes, memories, and kitchen experiments.
              </p>
              <div
                role="group"
                aria-label="Journal section"
                className={styles.switcher}
              >
                <button
                  aria-pressed={!cooking}
                  onClick={() => setCooking(false)}
                >
                  <Feather size={18} />
                  Recipe Notes
                </button>
                <button aria-pressed={cooking} onClick={() => setCooking(true)}>
                  <CookingPot size={18} />
                  Cooking Notes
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
