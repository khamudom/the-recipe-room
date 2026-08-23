"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import {
  Avatar,
  AvatarFallback,
  Dialog,
  Dropdown,
  DropdownItem,
  Separator,
} from "@khamudom/lumen-ui-react";
import { useAuth } from "../../../lib/auth-context";
import styles from "./avatar-dropdown.module.css";

const About = dynamic(() =>
  import("../about/about").then((mod) => mod.About)
);

export function AvatarDropdown() {
  const { user, signOut } = useAuth();
  const router = useRouter();
  const [isAboutModalOpen, setIsAboutModalOpen] = useState(false);

  const handleSignOut = async () => {
    try {
      await signOut();
      router.push("/");
    } catch (error) {
      console.error("Error signing out:", error);
    }
  };

  const getInitials = (email: string) => email.charAt(0).toUpperCase();

  return (
    <div className={styles.dropdownContainer}>
      <Dropdown
        align="end"
        className={styles.lumenDropdown}
        trigger={
          <Avatar size="md" aria-label="User menu">
            <AvatarFallback>
              {user?.email ? getInitials(user.email) : "?"}
            </AvatarFallback>
          </Avatar>
        }
      >
        {user && (
          <div className={styles.userInfo}>
            <span className={styles.userEmail}>{user.email}</span>
          </div>
        )}
        <DropdownItem onClick={() => router.push("/")}>Recipes</DropdownItem>
        {user && (
          <DropdownItem onClick={() => router.push("/add")}>
            Add Recipe
          </DropdownItem>
        )}
        <DropdownItem onClick={() => setIsAboutModalOpen(true)}>
          About
        </DropdownItem>
        {user && (
          <DropdownItem onClick={() => router.push("/profile")}>
            Profile
          </DropdownItem>
        )}
        <Separator />
        {user ? (
          <DropdownItem onClick={handleSignOut}>Sign Out</DropdownItem>
        ) : (
          <>
            <DropdownItem onClick={() => router.push("/auth/signin")}>
              Sign In
            </DropdownItem>
            <DropdownItem onClick={() => router.push("/auth/signup")}>
              Sign Up
            </DropdownItem>
          </>
        )}
      </Dropdown>

      <Dialog
        open={isAboutModalOpen}
        onOpenChange={setIsAboutModalOpen}
        heading="About The Recipe Room"
      >
        <About />
      </Dialog>
    </div>
  );
}
