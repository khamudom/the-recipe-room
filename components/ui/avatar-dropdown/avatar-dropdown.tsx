"use client";

import { useRef, useState, type MouseEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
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
          aria-label="User menu"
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
                  <ShieldCheck size={19} aria-hidden="true" /> Admin
                </Link>
              )}
              <Link href="/profile" className={styles.popoverItem} onClick={closeForNavigation}>
                <UserIcon size={19} aria-hidden /> Profile
              </Link>
              <Link href="/journal" className={styles.popoverItem} onClick={closeForNavigation}>
                <BookOpen size={19} aria-hidden /> Recipe Journal
              </Link>
              <Link href="/recently-viewed" className={styles.popoverItem} onClick={closeForNavigation}>
                <Clock size={19} aria-hidden /> Recently Viewed
              </Link>
            </>
          )}
          <Link href="/shopping-list" className={styles.popoverItem} onClick={closeForNavigation}>
            <ShoppingBasket size={19} aria-hidden /> Shopping List
          </Link>
          <button type="button" className={styles.popoverItem} onClick={handleAbout}>
            <Info size={19} aria-hidden /> About
          </button>
          <Separator />
          {loading ? null : user ? (
            <button type="button" className={styles.popoverItem} onClick={handleSignOut}>
              <LogOut size={19} aria-hidden /> Sign Out
            </button>
          ) : (
            <>
              <Link href="/auth/signin" className={styles.popoverItem} onClick={closeForNavigation}>
                <LogIn size={19} aria-hidden /> Sign In
              </Link>
              <Link href="/auth/signup" className={styles.popoverItem} onClick={closeForNavigation}>
                <UserPlus size={19} aria-hidden /> Sign Up
              </Link>
            </>
          )}
        </PopoverContent>
      </Popover>

      <Dialog
        open={isAboutModalOpen}
        onOpenChange={setIsAboutModalOpen}
        heading="About The Recipe Room"
        className={styles.aboutDialog}
        returnFocusRef={triggerRef}
      >
        <About />
      </Dialog>
    </div>
  );
}
