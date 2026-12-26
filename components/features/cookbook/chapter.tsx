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
  const { setOpen } = useChef();
  const path = usePathname();
  if (isStandalonePage(path)) return null;
  return (
    <nav className={styles.nav} aria-label={t("cookbook")}>
      <Link href="/" aria-current={path === "/" ? "page" : undefined}>
        <House />
        {t("home")}
      </Link>
      {user ? (
        <Link
          href="/my-recipes"
          aria-current={path === "/my-recipes" ? "page" : undefined}
        >
          <BookOpenText aria-hidden />
          {t("myRecipes")}
        </Link>
      ) : (
        <Link
          href="/search"
          aria-current={path === "/search" ? "page" : undefined}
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
          aria-current={path === "/add" ? "page" : undefined}
        >
          <CirclePlus />
          {t("addRecipe")}
        </Link>
      )}
      <button type="button" disabled={loading} onClick={(event) => setOpen(true, event.currentTarget)}>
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
          aria-current={path === "/profile" ? "page" : undefined}
        >
          <User />
          {user ? t("profile") : t("signIn")}
        </Link>
      )}
    </nav>
  );
}
