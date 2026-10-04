"use client";

import { createContext, useContext, type ElementType, type ReactNode } from "react";

/** Pass the shadcn/ui components installed in the host application. */
export interface ShadcnComponents {
  Button: ElementType;
  Alert: ElementType;
  AlertDescription: ElementType;
  AlertAction: ElementType;
  Empty: ElementType;
  EmptyHeader: ElementType;
  EmptyTitle: ElementType;
  EmptyDescription: ElementType;
  EmptyContent: ElementType;
  Skeleton: ElementType;
}

const UIContext = createContext<ShadcnComponents | null>(null);

export function SindreUIProvider({ components, children }: { components: ShadcnComponents; children: ReactNode }) {
  return <UIContext.Provider value={components}>{children}</UIContext.Provider>;
}

export function useShadcnComponents() { return useContext(UIContext); }
