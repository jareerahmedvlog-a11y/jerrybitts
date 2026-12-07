"use client";

import { createContext, useContext, useMemo } from "react";
import type { MenuData, MenuDeal, MenuProduct, PublicBranch, PublicSettings } from "@/lib/types";

type SiteData = {
  menu: MenuData;
  settings: PublicSettings;
  branches: PublicBranch[];
  productById: Map<string, MenuProduct>;
  dealById: Map<string, MenuDeal>;
};

const SiteDataContext = createContext<SiteData | null>(null);

export function SiteDataProvider({
  menu,
  settings,
  branches,
  children,
}: {
  menu: MenuData;
  settings: PublicSettings;
  branches: PublicBranch[];
  children: React.ReactNode;
}) {
  const value = useMemo(
    () => ({
      menu,
      settings,
      branches,
      productById: new Map(menu.products.map((p) => [p.id, p])),
      dealById: new Map(menu.deals.map((d) => [d.id, d])),
    }),
    [menu, settings, branches],
  );
  return <SiteDataContext.Provider value={value}>{children}</SiteDataContext.Provider>;
}

export function useSiteData() {
  const ctx = useContext(SiteDataContext);
  if (!ctx) throw new Error("useSiteData must be used inside SiteDataProvider");
  return ctx;
}
