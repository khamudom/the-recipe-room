"use client";

import { useRef, useState, type MouseEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  Avatar,
  AvatarFallback,
  Dialog,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Separator,
} from "@khamudom/lumen-ui-react";
import {
  BookOpen,
  Clock,
  Info,
  LogIn,
  LogOut,
  ShoppingBasket,
  ShieldCheck,
  User as UserIcon,
  UserPlus,
} from "lucide-react";
import type { User } from "@supabase/supabase-js";
import { useAuth } from "../../../lib/auth-context";
import { isRecipeAdministrator } from "@/lib/admin-access";
import { About } from "../about/about";
import { LanguagePicker } from "../language-picker/language-picker";
import styles from "./avatar-dropdown.module.css";

function firstLetter(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed ? trimmed.charAt(0).toUpperCase() : null;
}

function getUserInitials(user: User): string {
  return (
    firstLetter(user.user_metadata?.full_name) ??
    firstLetter(user.user_metadata?.name) ??
    firstLetter(user.email) ??
    firstLetter(user.user_metadata?.email) ??
    "U"
  );
}

export function AvatarDropdown() {
  const t = useTranslations("Account");
  const { user, loading, signOut } = useAuth();
  const router = useRouter();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [isAboutModalOpen, setIsAboutModalOpen] = useState(false);

  const closeForNavigation = (event: MouseEvent<HTMLAnchorElement>) => {
    // Keep the panel open when the user opens a link in another tab/window.
    if (
      !event.defaultPrevented &&
      event.button === 0 &&
      !event.metaKey &&
      !event.ctrlKey &&
      !event.shiftKey &&
      !event.altKey
    ) {
      triggerRef.current?.focus();
      setMenuOpen(false);
    }
  };

  const handleAbout = () => {
    setMenuOpen(false);
    setIsAboutModalOpen(true);
  };

  const handleSignOut = async () => {
    triggerRef.current?.focus();
    setMenuOpen(false);
    try {
      await signOut();
      router.push("/");
      // Session-dependent redirects, including /auth/signin, must be refetched.
      router.refresh();
    } catch (error) {
      console.error("Error signing out:", error);
    }
  };

  return (
    <div className={styles.dropdownContainer}>
      <Popover
        open={menuOpen}
        onOpenChange={setMenuOpen}
        className={styles.accountPopover}
        onBlur={(event) => {
          if (
            event.relatedTarget &&
            !event.currentTarget.contains(event.relatedTarget)
          ) {
            setMenuOpen(false);
          }
        }}
      >
        <PopoverTrigger
          ref={triggerRef}
          aria-label={t("userMenu")}
          className={styles.avatarButton}
        >
          <Avatar size="md" className={styles.avatar} aria-hidden="true">
            <AvatarFallback className={styles.initials}>
              {user ? (
                getUserInitials(user)
              ) : (
                <UserIcon size={20} aria-hidden="true" />
              )}
            </AvatarFallback>
          </Avatar>
        </PopoverTrigger>
        <PopoverContent align="end" className={styles.popoverContent}>
          {user && (
            <>
              <div className={styles.userInfo}>
                <span className={styles.userEmail}>{user.email}</span>
              </div>
              {!loading && isRecipeAdministrator(user) && (
                <Link href="/admin" className={styles.popoverItem} onClick={closeForNavigation}>
                  <ShieldCheck size={19} aria-hidden="true" /> {t("admin")}
                </Link>
              )}
              <Link href="/profile" className={styles.popoverItem} onClick={closeForNavigation}>
                <UserIcon size={19} aria-hidden /> {t("profile")}
              </Link>
              <Link href="/journal" className={styles.popoverItem} onClick={closeForNavigation}>
                <BookOpen size={19} aria-hidden /> {t("recipeJournal")}
              </Link>
              <Link href="/recently-viewed" className={styles.popoverItem} onClick={closeForNavigation}>
                <Clock size={19} aria-hidden /> {t("recentlyViewed")}
              </Link>
            </>
          )}
          <Link href="/shopping-list" className={styles.popoverItem} onClick={closeForNavigation}>
            <ShoppingBasket size={19} aria-hidden /> {t("shoppingList")}
          </Link>
          <button type="button" className={styles.popoverItem} onClick={handleAbout}>
            <Info size={19} aria-hidden /> {t("about")}
          </button>
          <LanguagePicker />
          <Separator />
          {loading ? null : user ? (
            <button type="button" className={styles.popoverItem} onClick={handleSignOut}>
              <LogOut size={19} aria-hidden /> {t("signOut")}
            </button>
          ) : (
            <>
              <Link href="/auth/signin" className={styles.popoverItem} onClick={closeForNavigation}>
                <LogIn size={19} aria-hidden /> {t("signIn")}
              </Link>
              <Link href="/auth/signup" className={styles.popoverItem} onClick={closeForNavigation}>
                <UserPlus size={19} aria-hidden /> {t("signUp")}
              </Link>
            </>
          )}
        </PopoverContent>
      </Popover>

      <Dialog
        open={isAboutModalOpen}
        onOpenChange={setIsAboutModalOpen}
        heading={t("aboutHeading")}
        className={styles.aboutDialog}
        returnFocusRef={triggerRef}
      >
        <About />
      </Dialog>
    </div>
  );
}
