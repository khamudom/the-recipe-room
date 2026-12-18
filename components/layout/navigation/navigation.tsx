"use client";

import { usePathname } from "next/navigation";
import { Chapter } from "@/components/features/cookbook/chapter";

export function Navigation() {
  return usePathname() === "/search" ? <Chapter /> : null;
}
