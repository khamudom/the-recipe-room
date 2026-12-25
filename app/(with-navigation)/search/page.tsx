import { Suspense } from "react";
import { SearchResultsClient } from "./search-results-client";
import { LoadingSkeleton } from "@/components/ui/loading-skeleton/loading-skeleton";
import styles from "@/components/features/cookbook/index-page.module.css";

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="book-page">
          <div className={styles.content}>
            <LoadingSkeleton
              variant="cards"
              count={6}
              label="Loading search results…"
            />
          </div>
        </div>
      }
    >
      <SearchResultsClient />
    </Suspense>
  );
}
