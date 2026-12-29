"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, type MouseEvent } from "react";
import {
  ChevronLeft,
  CirclePlus,
  BookOpenText,
  House,
  Search,
  User,
  ChefHat,
} from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { AvatarDropdown } from "@/components/ui/avatar-dropdown/avatar-dropdown";
import { useAuth } from "@/lib/auth-context";
import { isLegalPage } from "@/lib/legal-pages";
import { useChef } from "../ai-chef/chef-context";
import { Masthead, Sprig } from "./masthead";
import styles from "./chapter.module.css";

export function isStandalonePage(path: string) {
  return path.startsWith("/auth/") || path === "/offline" || isLegalPage(path);
}

type ChapterVariant =
  | "journal"
  | "favorites"
  | "history"
  | "collections"
  | "profile";

type BookNavigationItem = "home" | "library" | "add" | "profile";

export function Chapter({
  onBack,
  variant = "bar",
  account = true,
  actions,
}: {
  onBack?: () => void;
  variant?: "bar" | ChapterVariant;
  account?: boolean;
  actions?: React.ReactNode;
}) {
  const t = useTranslations("Navigation");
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
          <button type="button" onClick={onBack} aria-label={t("back")}>
            <ChevronLeft />
          </button>
        ) : standalone ? (
          <Link href="/" aria-label={t("home")}>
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
      <Link className={styles.logo} href="/" aria-label={t("homeLabel")}>
        <Masthead compact />
      </Link>
      {illustrated && (
        <blockquote>
          “{t(`quotes.${variant}`)}”
          <cite>— Chef Milo</cite>
          <Sprig />
        </blockquote>
      )}
    </header>
  );
}

export function BookNavigation() {
  const t = useTranslations("Navigation");
  const { user, loading } = useAuth();
  const { open: isChefOpen, setOpen } = useChef();
  const path = usePathname();
  const router = useRouter();
  const [pending, setPending] = useState<{
    from: string;
    item: BookNavigationItem;
  } | null>(null);
  const userId = user?.id;
  const currentItem: BookNavigationItem | null =
    path === "/"
      ? "home"
      : path === "/my-recipes" || path === "/search"
        ? "library"
        : path === "/add"
          ? "add"
          : path === "/profile"
            ? "profile"
            : null;
  const activeItem = pending?.from === path ? pending.item : currentItem;
  const activeIndex = isChefOpen
    ? 3
    : activeItem === "home"
      ? 0
      : activeItem === "library"
        ? 1
        : activeItem === "add"
          ? 2
          : activeItem === "profile"
            ? 4
            : undefined;

  useEffect(() => {
    setPending(null);
  }, [path]);

  useEffect(() => {
    router.prefetch("/");
    if (loading) return;

    if (userId) {
      router.prefetch("/my-recipes");
      router.prefetch("/add");
      router.prefetch("/profile");
    } else {
      router.prefetch("/search");
      router.prefetch("/auth/signin");
    }
  }, [loading, router, userId]);

  const select =
    (nextPath: string, item: BookNavigationItem) =>
    (event: MouseEvent<HTMLAnchorElement>) => {
      if (
        nextPath !== path &&
        event.button === 0 &&
        !event.metaKey &&
        !event.altKey &&
        !event.ctrlKey &&
        !event.shiftKey
      ) {
        setPending({ from: path, item });
      }
    };

  if (isStandalonePage(path)) return null;
  return (
    <nav
      className={styles.nav}
      aria-label={t("cookbook")}
      data-active-index={activeIndex}
    >
      <Link
        href="/"
        aria-current={
          !isChefOpen && activeItem === "home" ? "page" : undefined
        }
        onClick={select("/", "home")}
      >
        <House />
        {t("home")}
      </Link>
      {user ? (
        <Link
          href="/my-recipes"
          aria-current={
            !isChefOpen && activeItem === "library" ? "page" : undefined
          }
          onClick={select("/my-recipes", "library")}
        >
          <BookOpenText aria-hidden />
          {t("myRecipes")}
        </Link>
      ) : (
        <Link
          href="/search"
          aria-current={
            !isChefOpen && activeItem === "library" ? "page" : undefined
          }
          onClick={select("/search", "library")}
        >
          <Search aria-hidden />
          {t("search")}
        </Link>
      )}
      {loading ? (
        <span>
          <CirclePlus />
          {t("addRecipe")}
        </span>
      ) : (
        <Link
          href={user ? "/add" : "/auth/signin"}
          aria-current={
            !isChefOpen && activeItem === "add" ? "page" : undefined
          }
          onClick={select(user ? "/add" : "/auth/signin", "add")}
        >
          <CirclePlus />
          {t("addRecipe")}
        </Link>
      )}
      <button
        type="button"
        aria-pressed={isChefOpen}
        disabled={loading}
        onClick={(event) => setOpen(true, event.currentTarget)}
      >
        <ChefHat />
        {t("chefMilo")}
      </button>
      {loading ? (
        <span>
          <User />
          {t("signIn")}
        </span>
      ) : (
        <Link
          href={user ? "/profile" : "/auth/signin"}
          aria-current={
            !isChefOpen && activeItem === "profile" ? "page" : undefined
          }
          onClick={select(user ? "/profile" : "/auth/signin", "profile")}
        >
          <User />
          {user ? t("profile") : t("signIn")}
        </Link>
      )}
    </nav>
  );
}
