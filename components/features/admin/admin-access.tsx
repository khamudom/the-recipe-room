"use client";

import type { ReactNode } from "react";
import { useAuth } from "@/lib/auth-context";
import { isRecipeAdministrator } from "@/lib/admin-access";
import { LoadingSpinner } from "@/components/ui/loading-spinner/loading-spinner";
import { Notice } from "@/components/features/cookbook/notice";

/** App Router layouts may be reused across navigation; also gate the live client session. */
export function AdminAccess({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="book-page"><LoadingSpinner label="Checking access…" /></div>;
  if (!isRecipeAdministrator(user)) return <Notice title="Page unavailable">This page is restricted to administrators.</Notice>;
  return children;
}
