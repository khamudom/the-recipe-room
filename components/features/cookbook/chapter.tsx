"use client";

import Image from "next/image";
import Link from "next/link";
import {
  ChevronLeft,
  CirclePlus,
  BookOpenText,
  House,
  Search,
  User,
  ChefHat,
} from "lucide-react";
import { usePathname } from "next/navigation";
import { AvatarDropdown } from "@/components/ui/avatar-dropdown/avatar-dropdown";
import { useAuth } from "@/lib/auth-context";
import { isLegalPage } from "@/lib/legal-pages";
import { useChef } from "../ai-chef/chef-context";
import { Masthead, Sprig } from "./masthead";
import styles from "./chapter.module.css";

export function isStandalonePage(path: string) {
  return path.startsWith("/auth/") || path === "/offline" || isLegalPage(path);
}

const chapterQuotes = {
  journal: "Every recipe has a story worth keeping.",
  favorites: "A favorite? The one they ask you to make again.",
  history: "Look what you’ve been cooking! Seconds, anyone?",
  collections: "I’d give Sunday suppers their own collection.",
  profile: "My favorite ingredient in this cookbook? You.",
};

export function Chapter({
  onBack,
  variant = "bar",
  account = true,
  actions,
}: {
  onBack?: () => void;
  variant?: "bar" | keyof typeof chapterQuotes;
  account?: boolean;
  actions?: React.ReactNode;
}) {
  const standalone = isStandalonePage(usePathname());
  const illustrated = variant !== "bar";
  const scene = illustrated && variant !== "journal";
  return (
    <header
      className={`${styles.header} ${illustrated ? styles.journal : styles.bar} ${scene ? styles.scene : ""}`}
    >
      {illustrated && (
        <Image
          alt=""
          src={`/assets/cookbook/${variant}.webp`}
          fill
          sizes="(min-width:1000px) 1000px, 100vw"
          priority
        />
      )}
      <div className={styles.tools}>
        {onBack ? (
          <button type="button" onClick={onBack} aria-label="Back">
            <ChevronLeft />
          </button>
        ) : standalone ? (
          <Link href="/" aria-label="Home">
            <House />
          </Link>
        ) : null}
        {(actions || account) && (
          <div className={styles.actions}>
            {actions}
            {account && <AvatarDropdown />}
          </div>
        )}
      </div>
      <Link className={styles.logo} href="/" aria-label="The Recipe Room home">
        <Masthead compact />
      </Link>
      {illustrated && (
        <blockquote>
          “{chapterQuotes[variant]}”
          <cite>— Chef Milo</cite>
          <Sprig />
        </blockquote>
      )}
    </header>
  );
}

export function BookNavigation() {
  const { user, loading } = useAuth();
  const { setOpen } = useChef();
  const path = usePathname();
  if (isStandalonePage(path)) return null;
  return (
    <nav className={styles.nav} aria-label="Cookbook">
      <Link href="/" aria-current={path === "/" ? "page" : undefined}>
        <House />
        Home
      </Link>
      {user ? (
        <Link
          href="/my-recipes"
          aria-current={path === "/my-recipes" ? "page" : undefined}
        >
          <BookOpenText aria-hidden />
          My Recipes
        </Link>
      ) : (
        <Link
          href="/search"
          aria-current={path === "/search" ? "page" : undefined}
        >
          <Search aria-hidden />
          Search
        </Link>
      )}
      {loading ? (
        <span>
          <CirclePlus />
          Add Recipe
        </span>
      ) : (
        <Link
          href={user ? "/add" : "/auth/signin"}
          aria-current={path === "/add" ? "page" : undefined}
        >
          <CirclePlus />
          Add Recipe
        </Link>
      )}
      <button type="button" disabled={loading} onClick={(event) => setOpen(true, event.currentTarget)}>
        <ChefHat />
        Chef Milo
      </button>
      {loading ? (
        <span>
          <User />
          Sign In
        </span>
      ) : (
        <Link
          href={user ? "/profile" : "/auth/signin"}
          aria-current={path === "/profile" ? "page" : undefined}
        >
          <User />
          {user ? "Profile" : "Sign In"}
        </Link>
      )}
    </nav>
  );
}
