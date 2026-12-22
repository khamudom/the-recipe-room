"use client";

import { LoadingSpinner } from "@/components/ui/loading-spinner/loading-spinner";
import { useState } from "react";
import { useRouter } from "next/navigation";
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
  Plus,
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
  return (
    <header className={styles.kitchen}>
      <div className={styles.scene}>
        <Image
          src="/assets/cookbook/kitchen.webp"
          alt="Chef Milo welcomes you into the kitchen with his recipe book"
          fill
          priority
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
            ? "What shall we cook together today?"
            : "Your personal cookbook for the recipes you love."}
        </p>
        <Sprig />
      </div>
      <Form action="/search" role="search" className={styles.search}>
        <Search aria-hidden="true" />
        <input
          name="q"
          aria-label="Search recipes, categories or ingredients"
          placeholder="Search recipes, ingredients…"
          type="search"
          required
          pattern={String.raw`.*\S.*`}
        />
        <button aria-label="Search" type="submit">
          <ArrowRight aria-hidden="true" />
        </button>
      </Form>
    </header>
  );
}

function Home() {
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
    ? "Welcome, friend!"
    : first && first.length <= 12
      ? `Welcome, ${first}!`
      : "Welcome back!";
  // Prefetching /auth/signin while cookies still identify a member caches the
  // middleware redirect home, so wait until the session is known.
  const add = user || loading ? "/add" : "/auth/signin";
  const router = useRouter();
  const openRecent = () =>
    user ? router.push("/my-recipes") : setPanel("recent");
  const library = user ? "My Recipes" : "Recipes";
  const total =
    count == null ? "Browse" : `${count} recipe${count === 1 ? "" : "s"}`;

  return (
    <div className={styles.home} id="home">
      <KitchenHeader greeting={greeting} member={Boolean(user)} />
      <div className={styles.pages}>
        <nav className={styles.shortcuts} aria-label="Quick access">
          <button onClick={openRecent}>
            <BookOpenText aria-hidden="true" />
            {library}
            <small>{total}</small>
          </button>
          {organizer ? (
            <>
              <Link href="/favorites">
                <Heart aria-hidden />
                Favorites
                <small>
                  {organizer.favorites.length}{" "}
                  {organizer.favorites.length === 1 ? "recipe" : "recipes"}
                </small>
              </Link>
              <Link href="/collections">
                <Layers aria-hidden />
                Collections
                <small>
                  {organizer.collections.length}{" "}
                  {organizer.collections.length === 1
                    ? "collection"
                    : "collections"}
                </small>
              </Link>
            </>
          ) : (
            <>
              {" "}
              <button onClick={() => setPanel("featured")}>
                <ChefHat aria-hidden="true" />
                Featured<small>Chef’s picks</small>
              </button>
              <a href="#categories">
                <Layers aria-hidden="true" />
                Categories<small>{CATEGORIES.length} chapters</small>
              </a>
            </>
          )}{" "}
          {cooked ? (
            <Link href="/history">
              <Clock3 aria-hidden />
              Recently Cooked
              <small>
                {cooked.ids.length}{" "}
                {cooked.ids.length === 1 ? "recipe" : "recipes"}
              </small>
            </Link>
          ) : (
            <a href="#recent">
              <Clock3 aria-hidden="true" />
              Recent<small>Latest recipes</small>
            </a>
          )}
        </nav>
        <div className={organizer ? styles.personalSpread : styles.spread}>
          {owner && (spotlight.isPending || owned.isPending) ? (
            <LoadingSpinner label="Opening the cookbook…" />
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
            <LoadingSpinner label="Opening the cookbook…" />
          )}
          <section id="recent" className={styles.recent}>
            <div className={styles.heading}>
              <h2>Recently Added</h2>
              {!!recent.length && (
                <button onClick={openRecent}>
                  See All <ArrowRight size={18} aria-hidden="true" />
                </button>
              )}
            </div>
            {shelf.isPending ? (
              <LoadingSpinner label="Loading recipes…" />
            ) : shelf.isError && !recent.length ? (
              <button onClick={() => shelf.refetch()}>
                Couldn’t load recipes. Try again
              </button>
            ) : recent.length ? (
              <RecipeShelf
                recipes={(others.length ? others : recent).slice(0, 3)}
              />
            ) : (
              <Link href={add}>
                Start your cookbook with a recipe you love.
              </Link>
            )}
          </section>
          {organizer && (
            <section className={styles.saved}>
              <div className={styles.heading}>
                <h2>Favorites</h2>
                <Link href="/favorites">
                  See All <ArrowRight size={18} aria-hidden />
                </Link>
              </div>
              {organizer.favorites.length ? (
                <RecipeShelf pair recipes={organizer.favorites.slice(0, 2)} />
              ) : (
                <p>Tap a heart to save your favorite recipes here.</p>
              )}
            </section>
          )}
        </div>
        <div className={styles.create}>
          <Sprig />
          <Link href={add}>
            <Plus aria-hidden="true" />
            Create a Recipe
          </Link>
          <Sprig />
        </div>
        <CategoriesSection />
        {picks.length > 0 && (
          <section>
            <div className={styles.heading}>
              <h2>Featured Recipes</h2>
              <button onClick={() => setPanel("featured")}>
                See All <ArrowRight size={18} aria-hidden="true" />
              </button>
            </div>
            <RecipeShelf carousel recipes={picks} />
          </section>
        )}
        {featured.isError && (
          <button onClick={() => featured.refetch()}>
            Couldn’t load featured recipes. Try again
          </button>
        )}
      </div>
      <Dialog
        open={!!panel}
        onOpenChange={(open) => {
          if (!open) setPanel(null);
        }}
        heading={panel === "featured" ? "Featured Recipes" : library}
        className={styles.dialog}
      >
        {panel && (
          <div className={styles.list}>
            <RecipeShelf recipes={panel === "featured" ? picks : recent} />
            {currentPanel.isPending && <LoadingSpinner label="Loading recipes…" />}
            {currentPanel.isError ? (
              <button onClick={() => currentPanel.refetch()}>Try again</button>
            ) : panel === "recent" && shelf.hasNextPage ? (
              <button
                disabled={shelf.isFetchingNextPage}
                onClick={() => shelf.fetchNextPage()}
              >
                {shelf.isFetchingNextPage ? (
                  <LoadingSpinner size="small" centered={false} label="Loading more recipes…" />
                ) : (
                  "More recipes"
                )}
              </button>
            ) : null}
            {panel === "recent" && count === 0 && (
              <Link href={add}>Add your first recipe</Link>
            )}
            {panel === "featured" && featured.isSuccess && !picks.length && (
              <p>No featured recipes yet.</p>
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
