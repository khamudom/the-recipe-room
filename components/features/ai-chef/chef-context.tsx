"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

const ChefContext = createContext<{
  open: boolean;
  setOpen: (open: boolean) => void;
}>({
  open: false,
  setOpen: () => {},
});

export function ChefProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <ChefContext.Provider value={{ open, setOpen }}>
      {children}
    </ChefContext.Provider>
  );
}

export const useChef = () => useContext(ChefContext);
