"use client";

import { LoadingSpinner } from "@/components/ui/loading-spinner/loading-spinner";
import { LoadingSkeleton } from "@/components/ui/loading-skeleton/loading-skeleton";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Dialog } from "@khamudom/lumen-ui-react";
import {
  Heart,
  Layers,
  Plus,
  Pencil,
  Trash2,
  BookOpenText,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import {
  useOrganizer,
  useOrganizerChange,
  type Collection,
} from "@/hooks/use-organizer";
import { useCookbookShelf } from "@/hooks/use-recipes-query";
import type { RecipeSummary } from "@/types/recipe";
import { Chapter } from "./chapter";
import { Sprig } from "./masthead";
import { RecipeShelf } from "./recipe-shelf";
import { CollectionForm, MembershipList } from "./organizer-controls";
import styles from "./organizer.module.css";

function Browse({ recipes }: { recipes: RecipeSummary[] }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [sort, setSort] = useState("recent");
  const categories = Array.from(
    new Set(recipes.map((r) => r.category).filter(Boolean)),
  ).sort();
  const active = categories.includes(category) ? category : "";
  const results = recipes.filter(
    (r) =>
      (!active || r.category === active) &&
      r.title.toLowerCase().includes(query.trim().toLowerCase()),
  );
  if (sort === "title") results.sort((a, b) => a.title.localeCompare(b.title));
  return (
    <>
      <div className={styles.filters}>
        <input
          type="search"
          aria-label="Search saved recipes"
          placeholder="Search by recipe title…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select
          aria-label="Category"
          value={active}
          onChange={(e) => setCategory(e.target.value)}
        >
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <select
          aria-label="Sort recipes"
          value={sort}
          onChange={(e) => setSort(e.target.value)}
        >
          <option value="recent">Last saved</option>
          <option value="title">A to Z</option>
        </select>
      </div>
      {results.length ? (
        <RecipeShelf recipes={results} />
      ) : (
        <p role="status">No recipes match these filters.</p>
      )}
    </>
  );
}

function RecipePicker({ book }: { book: Collection }) {
  const { user } = useAuth();
  const shelf = useCookbookShelf(user?.id, !!user);
  const { data } = useOrganizer();
  const candidates = new Map(
    [
      ...book.recipes,
      ...(data?.favorites ?? []),
      ...(shelf.data?.pages.flatMap((p) => p.items) ?? []),
    ].map((r) => [r.id, r]),
  );
  const saved = new Set(book.recipes.map((r) => r.id));
  return (
    <div className={styles.form}>
      <p>
        Select a recipe to add or remove it. Checked recipes belong to this
        collection.
      </p>
      <MembershipList
        items={Array.from(candidates.values(), (r) => ({
          name: r.title,
          recipeId: r.id,
          collectionId: book.id,
          saved: saved.has(r.id),
        }))}
      />
      {shelf.isPending ? (
        <LoadingSpinner label="Opening your cookbook…" />
      ) : shelf.isError ? (
        <button onClick={() => shelf.refetch()}>Retry loading recipes</button>
      ) : shelf.hasNextPage ? (
        <button
          disabled={shelf.isFetchingNextPage}
          onClick={() => shelf.fetchNextPage()}
        >
          More recipes
        </button>
      ) : (
        !candidates.size && <Link href="/add">Add your first recipe</Link>
      )}
    </div>
  );
}

function BookActions({ book }: { book?: Collection }) {
  const [panel, setPanel] = useState<"form" | "remove" | "picker" | null>(null);
  const change = useOrganizerChange();
  const router = useRouter();
  return (
    <div className={styles.actions}>
      {book ? (
        <>
          <button className="book-action" onClick={() => setPanel("picker")}>
            <BookOpenText size={19} />
            Manage Recipes
          </button>
          <button onClick={() => setPanel("form")}>
            <Pencil size={17} />
            Edit
          </button>
          <button
            onClick={() => {
              change.reset();
              setPanel("remove");
            }}
          >
            <Trash2 size={17} />
            Delete
          </button>
        </>
      ) : (
        <button className="book-action" onClick={() => setPanel("form")}>
          <Plus size={20} />
          New Collection
        </button>
      )}
      <Dialog
        open={!!panel}
        onOpenChange={(value) => {
          if (!value) setPanel(null);
        }}
        heading={
          panel === "remove"
            ? "Delete Collection?"
            : panel === "picker"
              ? "Manage Recipes"
              : book
                ? "Edit Collection"
                : "New Collection"
        }
      >
        {panel === "form" ? (
          <CollectionForm book={book} onDone={() => setPanel(null)} />
        ) : panel === "picker" && book ? (
          <RecipePicker book={book} />
        ) : panel === "remove" && book ? (
          <div className={styles.form}>
            <p>
              Delete “{book.name}”? Your recipes and favorites will stay in your
              cookbook.
            </p>
            {change.isError && (
              <p role="alert">Couldn’t delete the collection. Try again.</p>
            )}
            <button onClick={() => setPanel(null)}>Cancel</button>
            <button
              className={styles.new}
              disabled={change.isPending}
              onClick={() =>
                change.mutate(
                  { kind: "delete", id: book.id },
                  { onSuccess: () => router.replace("/collections") },
                )
              }
            >
              Delete Collection
            </button>
          </div>
        ) : null}
      </Dialog>
    </div>
  );
}

function BookCover({ book }: { book: Collection }) {
  const [failed, setFailed] = useState(false);
  const photo = book.recipes.find((r) => r.image)?.image;
  return (
    <Link className={styles.cover} href={"/collections/" + book.id}>
      <div>
        <Image
          fill
          alt=""
          sizes="(max-width:640px) 85vw, 330px"
          src={(!failed && photo) || "/assets/cookbook/pen.webp"}
          onError={() => setFailed(true)}
        />
      </div>
      <h2>{book.name}</h2>
      <span>
        {book.recipes.length} {book.recipes.length === 1 ? "recipe" : "recipes"}
      </span>
      {book.description && <p>{book.description}</p>}
    </Link>
  );
}

export function Organizer({
  section,
  id,
}: {
  section: "favorites" | "collections";
  id?: string;
}) {
  const { user, loading } = useAuth();
  const { data, isPending, isError, refetch } = useOrganizer();
  const favorites = section === "favorites";
  const book = data?.collections.find((c) => c.id === id);
  const recipes = favorites ? data?.favorites : book?.recipes;
  const Icon = favorites ? Heart : Layers;
  return (
    <div className="book-page">
      <div className="book-width">
        <Chapter variant={section} />
        <section className={"book-sheet " + styles.page}>
          <nav aria-label="Recipe organizer">
            <Link
              href="/favorites"
              aria-current={favorites ? "page" : undefined}
            >
              <Heart size={18} />
              Favorites
            </Link>
            <Link
              href="/collections"
              aria-current={!favorites ? "page" : undefined}
            >
              <Layers size={18} />
              Collections
            </Link>
          </nav>
          <header>
            <Icon aria-hidden />
            <h1>
              {book?.name ?? (favorites ? "My Favorites" : "My Collections")}
            </h1>
            <Sprig />
          </header>
          {loading ? (
            <LoadingSpinner label="Opening your cookbook…" />
          ) : !user ? (
            <Link href="/auth/signin" className="book-action">
              Sign in to view your {section}
            </Link>
          ) : isPending ? (
            <LoadingSkeleton
              variant={favorites || id ? "shelf" : "covers"}
              count={favorites || id ? 6 : 4}
              label="Opening your cookbook…"
            />
          ) : isError ? (
            <button onClick={() => refetch()}>
              Couldn’t open your cookbook. Try again
            </button>
          ) : !data ? (
            <p role="status">Favorites and collections aren’t available yet.</p>
          ) : id && !book ? (
            <Link href="/collections">
              Collection unavailable. View all collections
            </Link>
          ) : (
            <>
              {book?.description && (
                <p>
                  <em>{book.description}</em>
                </p>
              )}
              {!favorites && <BookActions key={id} book={book} />}
              {recipes ? (
                recipes.length ? (
                  <Browse recipes={recipes} />
                ) : (
                  <div className={styles.empty}>
                    <p>
                      {favorites
                        ? "Tap the heart on a recipe to keep it here."
                        : "Choose Manage Recipes to fill this collection from your cookbook and favorites."}
                    </p>
                    <Link href="/">Browse recipes</Link>
                  </div>
                )
              ) : data.collections.length ? (
                <div className={styles.books}>
                  {data.collections.map((c) => (
                    <BookCover book={c} key={c.id} />
                  ))}
                </div>
              ) : (
                <div className={styles.empty}>
                  <p>
                    Gather recipes for a family tradition, a favorite season, or
                    your next dinner party.
                  </p>
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
