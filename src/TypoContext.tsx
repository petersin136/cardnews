import React, { createContext, useContext } from "react";
import { DEFAULT_TYPO, type Typo } from "./typo.js";

const TypoCtx = createContext<Typo>(DEFAULT_TYPO);

export function TypoProvider({
  typo,
  children,
}: {
  typo: Typo;
  children: React.ReactNode;
}) {
  return <TypoCtx.Provider value={typo}>{children}</TypoCtx.Provider>;
}

export function useTypo(): Typo {
  return useContext(TypoCtx);
}
