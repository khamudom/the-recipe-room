"use client";

import { LoadingSpinner } from "@/components/ui/loading-spinner/loading-spinner";
import Link from "next/link";
import { Clock } from "lucide-react";
import { Chapter } from "@/components/features/cookbook/chapter";
import { RecentlyViewed } from "@/components/features/cookbook/recently-viewed";
import { Sprig } from "@/components/features/cookbook/masthead";
import styles from "@/components/features/cookbook/organizer.module.css";
import { useAuth } from "@/lib/auth-context";

export default function RecentlyViewedPage() {
  const { user, loading } = useAuth();
  return (
    <div className="book-page">
      <div className="book-width">
        <Chapter variant="journal" />
        <div className={"book-sheet " + styles.page}>
          <header>
            <Clock aria-hidden />
            <h1>Recently Viewed</h1>
            <Sprig />
          </header>
          {loading ? (
            <LoadingSpinner label="Opening your cookbook…" />
          ) : user ? (
            <RecentlyViewed key={user.id} owner={user.id} />
          ) : (
            <Link className="book-action" href="/auth/signin">
              Sign in to view your recent recipes
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
