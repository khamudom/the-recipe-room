"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Toast } from "@khamudom/lumen-ui-react";
import { useAuth } from "@/lib/auth-context";
import styles from "./chef-context.module.css";

const ChefContext = createContext<{
  open: boolean;
  setOpen: (open: boolean, trigger?: HTMLButtonElement) => void;
}>({
  open: false,
  setOpen: () => {},
});

export function ChefProvider({ children }: { children: ReactNode }) {
  const t = useTranslations("AIChef");
  const { user, loading } = useAuth();
  const userId = !loading && user && !user.is_anonymous ? user.id : null;
  const [openFor, setOpenFor] = useState<string | null>(null);
  const [showSignIn, setShowSignIn] = useState(false);
  const signInTrigger = useRef<HTMLButtonElement | null>(null);
  const signInToast = useRef<HTMLDivElement | null>(null);
  const signInVisible = showSignIn && !loading && !userId;
  const open = userId !== null && openFor === userId;

  useEffect(() => {
    if (openFor && openFor !== userId) setOpenFor(null);
    if (userId) setShowSignIn(false);
  }, [openFor, userId]);

  const setOpen = useCallback(
    (nextOpen: boolean, trigger?: HTMLButtonElement) => {
      if (!nextOpen) {
        setOpenFor(null);
        return;
      }
      if (loading) return;
      if (!userId) {
        const sameTrigger = !!trigger && signInTrigger.current === trigger;
        signInTrigger.current = trigger ?? null;
        setShowSignIn((visible) => !(visible && sameTrigger));
        return;
      }
      setShowSignIn(false);
      setOpenFor(userId);
    },
    [loading, userId],
  );

  const dismissSignIn = useCallback(() => {
    setShowSignIn(false);
    if (signInTrigger.current?.isConnected) {
      signInTrigger.current.focus({ preventScroll: true });
    }
  }, []);

  useEffect(() => {
    if (!signInVisible) return;

    function handleOutsideClick(event: MouseEvent) {
      const target = event.target;
      if (
        !(target instanceof Node) ||
        signInToast.current?.contains(target) ||
        signInTrigger.current?.contains(target)
      ) {
        return;
      }

      // Let the clicked element keep its normal action and focus.
      setShowSignIn(false);
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key !== "Escape" || event.defaultPrevented) return;

      const active = document.activeElement;
      if (signInToast.current?.contains(active) || active === signInTrigger.current) {
        event.preventDefault();
        dismissSignIn();
      } else {
        setShowSignIn(false);
      }
    }

    document.addEventListener("click", handleOutsideClick, true);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("click", handleOutsideClick, true);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [signInVisible, dismissSignIn]);

  return (
    <ChefContext.Provider value={{ open, setOpen }}>
      {children}
      <div role="status" aria-atomic="true">
        {signInVisible && (
          <Toast
            ref={signInToast}
            role="group"
            className={styles.signInToast}
            title={t("signInRequired")}
            description={t("signInDescription")}
            action={
              <div className={styles.actions}>
                <Link href="/auth/signin" onClick={() => setShowSignIn(false)}>
                  {t("signIn")}
                </Link>
                <button
                  type="button"
                  className={styles.guestButton}
                  onClick={dismissSignIn}
                >
                  {t("continueAsGuest")}
                </button>
              </div>
            }
            onClose={dismissSignIn}
          />
        )}
      </div>
    </ChefContext.Provider>
  );
}

export const useChef = () => useContext(ChefContext);
