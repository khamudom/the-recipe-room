import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth-helpers";
import { isRecipeAdministrator } from "@/lib/admin-access";
import { AdminAccess } from "@/components/features/admin/admin-access";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();
  if (!isRecipeAdministrator(user)) notFound();
  return <AdminAccess>{children}</AdminAccess>;
}
