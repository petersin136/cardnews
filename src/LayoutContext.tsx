import React, { createContext, useContext } from "react";
import {
  getLayout,
  withTextAlign,
  type LayoutConfig,
  type LayoutMode,
} from "./layoutMode.js";

const LayoutCtx = createContext<LayoutConfig>(getLayout("feed"));

export function LayoutProvider({
  mode,
  textAlign,
  layout: layoutOverride,
  children,
}: {
  mode: LayoutMode;
  textAlign?: "start" | "center";
  layout?: LayoutConfig;
  children: React.ReactNode;
}) {
  const base = layoutOverride ?? getLayout(mode);
  const value = withTextAlign(base, textAlign);
  return (
    <LayoutCtx.Provider value={value}>{children}</LayoutCtx.Provider>
  );
}

export function useLayout(): LayoutConfig {
  return useContext(LayoutCtx);
}
