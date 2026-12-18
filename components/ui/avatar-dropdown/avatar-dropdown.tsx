"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Avatar,
  AvatarFallback,
  Dialog,
  Dropdown,
  DropdownItem,
  Separator,
} from "@khamudom/lumen-ui-react";
import {
  BookOpen,
  Clock,
  Info,
  LogIn,
  LogOut,
  ShoppingBasket,
  User as UserIcon,
  UserPlus,
} from "lucide-react";
import type { User } from "@supabase/supabase-js";
import { useAuth } from "../../../lib/auth-context";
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
  const { user, signOut } = useAuth();
  const router = useRouter();
  const menuRef = useRef<HTMLDetailsElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [isAboutModalOpen, setIsAboutModalOpen] = useState(false);

  useEffect(() => {
    if (!menuOpen) return;

    const closeOutside = (event: PointerEvent) => {
      if (menuRef.current && !event.composedPath().includes(menuRef.current)) {
        setMenuOpen(false);
      }
    };

    document.addEventListener("pointerdown", closeOutside, true);
    return () => document.removeEventListener("pointerdown", closeOutside, true);
  }, [menuOpen]);

  const handleSignOut = async () => {
    try {
      await signOut();
      router.push("/");
    } catch (error) {
      console.error("Error signing out:", error);
    }
  };

  return (
    <div className={styles.dropdownContainer}>
      <Dropdown
        ref={menuRef}
        open={menuOpen}
        onOpenChange={setMenuOpen}
        align="end"
        className={styles.lumenDropdown}
        triggerShape="circle"
        trigger={
          <Avatar size="md" className={styles.avatar} aria-label="User menu">
            <AvatarFallback className={styles.initials}>
              {user ? (
                getUserInitials(user)
              ) : (
                <UserIcon size={20} aria-hidden="true" />
              )}
            </AvatarFallback>
          </Avatar>
        }
      >
        {user && (
          <div className={styles.userInfo}>
            <span className={styles.userEmail}>{user.email}</span>
          </div>
        )}
        {user && (
          <DropdownItem onClick={() => router.push("/profile")}>
            <UserIcon size={19} aria-hidden /> Profile
          </DropdownItem>
        )}
        {user && (
          <DropdownItem onClick={() => router.push("/journal")}>
            <BookOpen size={19} aria-hidden /> Recipe Journal
          </DropdownItem>
        )}
        {user && (
          <DropdownItem onClick={() => router.push("/recently-viewed")}>
            <Clock size={19} aria-hidden /> Recently Viewed
          </DropdownItem>
        )}
        <DropdownItem onClick={() => router.push("/shopping-list")}>
          <ShoppingBasket size={19} aria-hidden /> Shopping List
        </DropdownItem>
        <DropdownItem onClick={() => setIsAboutModalOpen(true)}>
          <Info size={19} aria-hidden /> About
        </DropdownItem>
        <Separator />
        {user ? (
          <DropdownItem onClick={handleSignOut}>
            <LogOut size={19} aria-hidden /> Sign Out
          </DropdownItem>
        ) : (
          <>
            <DropdownItem onClick={() => router.push("/auth/signin")}>
              <LogIn size={19} aria-hidden /> Sign In
            </DropdownItem>
            <DropdownItem onClick={() => router.push("/auth/signup")}>
              <UserPlus size={19} aria-hidden /> Sign Up
            </DropdownItem>
          </>
        )}
      </Dropdown>

      <Dialog
        open={isAboutModalOpen}
        onOpenChange={setIsAboutModalOpen}
        heading="About The Recipe Room"
        className={styles.aboutDialog}
      >
        <About />
      </Dialog>
    </div>
  );
}
