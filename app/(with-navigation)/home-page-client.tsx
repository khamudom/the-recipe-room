"use client";

import { LoadingSpinner } from "@/components/ui/loading-spinner/loading-spinner";
import { LoadingSkeleton } from "@/components/ui/loading-skeleton/loading-skeleton";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import Form from "next/form";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BookOpenText,
  ChefHat,
  Clock3,
  Heart,
  Layers,
  Search,
} from "lucide-react";
import { Dialog } from "@khamudom/lumen-ui-react";
import { AvatarDropdown } from "@/components/ui/avatar-dropdown/avatar-dropdown";
import { ErrorBoundary } from "@/components/ui/error-boundary/error-boundary";
import { CategoriesSection } from "@/components/features/categories-section/categories-section";
import { Masthead, Sprig } from "@/components/features/cookbook/masthead";
import {
  CoverStory,
  RecipeShelf,
} from "@/components/features/cookbook/recipe-shelf";
import {
  useCookbookShelf,
  useFeaturedRecipes,
} from "@/hooks/use-recipes-query";
import { useCookedRecipes } from "@/hooks/use-cooking-history";
import { useCookbookSpotlight } from "@/hooks/use-cookbook-spotlight";
import { resolveCookbookSpotlight } from "@/lib/cookbook-spotlight";
import { CookbookSpotlight } from "@/components/features/cookbook/cookbook-spotlight";
import { useOrganizer } from "@/hooks/use-organizer";
import { useAuth } from "@/lib/auth-context";
import { CATEGORIES } from "@/lib/constants";
import styles from "../home.module.css";

function KitchenHeader({
  greeting,
  member,
}: {
  greeting: string;
  member: boolean;
}) {
  const t = useTranslations("Home");
  return (
    <header className={styles.kitchen}>
      <div className={styles.scene}>
        <Image
          src="/assets/cookbook/kitchen.webp"
          alt={t("heroAlt")}
          fill
          priority
          fetchPriority="high"
          sizes="(min-width: 900px) 70vw, 100vw"
        />
      </div>
      <div className={styles.account}>
        <AvatarDropdown />
      </div>
      <div className={styles.signature}>
        <Masthead />
      </div>
      <div className={styles.welcome}>
        <strong>{greeting}</strong>
        <p>
          {member
            ? t("memberPrompt")
            : t("guestPrompt")}
        </p>
        <Sprig />
      </div>
      <Form action="/search" role="search" className={styles.search}>
        <Search aria-hidden="true" />
        <input
          name="q"
          aria-label={t("searchLabel")}
          placeholder={t("searchPlaceholder")}
          type="search"
          required
          pattern={String.raw`.*\S.*`}
        />
        <button aria-label={t("search")} type="submit">
          <ArrowRight aria-hidden="true" />
        </button>
      </Form>
    </header>
  );
}

function Home() {
  const t = useTranslations("Home");
  const { user, loading } = useAuth();
  const [panel, setPanel] = useState<"recent" | "featured" | null>(null);
  const { data: organizer } = useOrganizer();
  const { data: cooked } = useCookedRecipes();
  const featured = useFeaturedRecipes();
  const owner = !loading && user && !user.is_anonymous ? user.id : undefined;
  const shelf = useCookbookShelf(owner, !loading);
  const owned = useCookbookShelf(owner, !!owner, true);
  const spotlight = useCookbookSpotlight(owner);
  const recent = shelf.data?.pages.flatMap((page) => page.items) ?? [];
  const firstPage = shelf.data?.pages[0];
  const count = firstPage?.count;
  const picks = featured.data ?? [];
  const { recipe: cover, personal } = resolveCookbookSpotlight({
    member: !!owner, pinned: spotlight.data, firstPage: owned.data?.pages[0]?.items, recent: owned.data?.pages.flatMap((page) => page.items) ?? [], featured: picks,
  });
  const currentPanel = panel === "featured" ? featured : shelf;
  const others = recent.filter((item) => item.id !== cover?.id);
  const name = user?.user_metadata?.full_name ?? user?.user_metadata?.name;
  const first = typeof name === "string" ? name.trim().split(/\s+/)[0] : "";
  const greeting = !user
    ? t("welcomeFriend")
    : first && first.length <= 12
      ? t("welcomeName", { name: first })
      : t("welcomeBack");
  // Prefetching /auth/signin while cookies still identify a member caches the
  // middleware redirect home, so wait until the session is known.
  const add = user || loading ? "/add" : "/auth/signin";
  const router = useRouter();
  const openRecent = () =>
    user ? router.push("/my-recipes") : setPanel("recent");
  const library = user ? t("myRecipes") : t("recipes");
  const total =
    count == null ? t("browse") : t("recipeCount", { count });

  return (
    <div className={styles.home} id="home">
      <KitchenHeader greeting={greeting} member={Boolean(user)} />
      <div className={styles.pages}>
        <nav className={styles.shortcuts} aria-label={t("quickAccess")}>
          <button onClick={openRecent}>
            <BookOpenText aria-hidden="true" />
            {library}
            <small>{total}</small>
          </button>
          {organizer ? (
            <>
              <Link href="/favorites">
                <Heart aria-hidden />
                {t("favorites")}
                <small>
                  {t("recipeCount", { count: organizer.favorites.length })}
                </small>
              </Link>
              <Link href="/collections">
                <Layers aria-hidden />
                {t("collections")}
                <small>
                  {t("collectionCount", {
                    count: organizer.collections.length,
                  })}
                </small>
              </Link>
            </>
          ) : (
            <>
              {" "}
              <button onClick={() => setPanel("featured")}>
                <ChefHat aria-hidden="true" />
                {t("featured")}<small>{t("chefPicks")}</small>
              </button>
              <a href="#categories">
                <Layers aria-hidden="true" />
                {t("categories")}<small>{t("chapterCount", { count: CATEGORIES.length })}</small>
              </a>
            </>
          )}{" "}
          {cooked ? (
            <Link href="/history">
              <Clock3 aria-hidden />
              {t("recentlyCooked")}
              <small>
                {t("recipeCount", { count: cooked.ids.length })}
              </small>
            </Link>
          ) : (
            <a href="#recent">
              <Clock3 aria-hidden="true" />
              {t("recent")}<small>{t("latestRecipes")}</small>
            </a>
          )}
        </nav>
        <div className={organizer ? styles.personalSpread : styles.spread}>
          {owner && (spotlight.isPending || owned.isPending) ? (
              <LoadingSkeleton variant="story" label={t("openingCookbook")} />
          ) : cover || (!featured.isPending && !shelf.isPending) ? (
            owner && personal && cover ? (
              <CookbookSpotlight
                key={owner}
                owner={owner}
                recipe={cover}
                add={add}
                pinned={spotlight.data}
                count={owned.data?.pages[0]?.count}
                loadFailed={spotlight.isError}
                retry={() => void spotlight.refetch()}
              />
            ) : (
              <CoverStory recipe={cover} personal={personal} add={add} />
            )
          ) : (
            <LoadingSkeleton variant="story" label={t("openingCookbook")} />
          )}
          <section id="recent" className={styles.recent}>
            <div className={styles.heading}>
              <h2>{t("recentlyAdded")}</h2>
              {!!recent.length && (
                <button onClick={openRecent}>
                  {t("seeAll")} <ArrowRight size={18} aria-hidden="true" />
                </button>
              )}
            </div>
            {shelf.isPending ? (
              <LoadingSkeleton variant="shelf" label={t("loadingRecipes")} />
            ) : shelf.isError && !recent.length ? (
              <button onClick={() => shelf.refetch()}>
                {t("loadError")}
              </button>
            ) : recent.length ? (
              <RecipeShelf
                recipes={(others.length ? others : recent).slice(0, 3)}
              />
            ) : (
              <Link href={add}>
                {t("startCookbook")}
              </Link>
            )}
          </section>
          {organizer && (
            <section className={styles.saved}>
              <div className={styles.heading}>
                <h2>{t("favorites")}</h2>
                <Link href="/favorites">
                  {t("seeAll")} <ArrowRight size={18} aria-hidden />
                </Link>
              </div>
              {organizer.favorites.length ? (
                <RecipeShelf pair recipes={organizer.favorites.slice(0, 2)} />
              ) : (
                <p>{t("emptyFavorites")}</p>
              )}
            </section>
          )}
        </div>
        <CategoriesSection />
        {picks.length > 0 && (
          <section>
            <div className={styles.heading}>
              <h2>{t("featuredRecipes")}</h2>
              <button onClick={() => setPanel("featured")}>
                {t("seeAll")} <ArrowRight size={18} aria-hidden="true" />
              </button>
            </div>
            <RecipeShelf carousel recipes={picks} />
          </section>
        )}
        {featured.isError && (
          <button onClick={() => featured.refetch()}>
            {t("loadFeaturedError")}
          </button>
        )}
      </div>
      <Dialog
        open={!!panel}
        onOpenChange={(open) => {
          if (!open) setPanel(null);
        }}
        heading={panel === "featured" ? t("featuredRecipes") : library}
        className={styles.dialog}
      >
        {panel && (
          <div className={styles.list}>
            {currentPanel.isPending ? (
              <LoadingSkeleton variant="shelf" label={t("loadingRecipes")} />
            ) : (
              <RecipeShelf recipes={panel === "featured" ? picks : recent} />
            )}
            {currentPanel.isError ? (
              <button onClick={() => currentPanel.refetch()}>{t("tryAgain")}</button>
            ) : panel === "recent" && shelf.hasNextPage ? (
              <button
                disabled={shelf.isFetchingNextPage}
                onClick={() => shelf.fetchNextPage()}
              >
                {shelf.isFetchingNextPage ? (
                  <LoadingSpinner size="small" centered={false} label={t("loadingMore")} />
                ) : (
                  t("moreRecipes")
                )}
              </button>
            ) : null}
            {panel === "recent" && count === 0 && (
              <Link href={add}>{t("addFirstRecipe")}</Link>
            )}
            {panel === "featured" && featured.isSuccess && !picks.length && (
              <p>{t("noFeatured")}</p>
            )}
          </div>
        )}
      </Dialog>
    </div>
  );
}

export function HomePageClient() {
  return (
    <ErrorBoundary>
      <Home />
    </ErrorBoundary>
  );
}
