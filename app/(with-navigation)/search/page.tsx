import { Suspense } from "react";
import { SearchResultsClient } from "./search-results-client";
import { LoadingSkeleton } from "@/components/ui/loading-skeleton/loading-skeleton";
import styles from "@/components/features/cookbook/index-page.module.css";
import { getTranslations } from "next-intl/server";

export default async function SearchPage() {
  const t = await getTranslations("Search");

  return (
    <Suspense
      fallback={
        <div className="book-page">
          <div className={styles.content}>
            <LoadingSkeleton
              variant="cards"
              count={6}
              label={t("loadingResults")}
            />
          </div>
        </div>
      }
    >
      <SearchResultsClient />
    </Suspense>
  );
}
