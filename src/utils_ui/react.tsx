"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { X } from "lucide-react";
import { useShadcnComponents } from "./shadcn.js";
import { cn } from "./styles.js";

export { SindreUIProvider } from "./shadcn.js";
export type { ShadcnComponents } from "./shadcn.js";
export { PageHeader } from "./page_header.js";
export type { PageHeaderProps } from "./page_header.js";

export interface Notice { id: number; message: string; tone: "info" | "success" | "error" }
interface NotifyContextValue {
  notices: readonly Notice[];
  notify(message: string, tone?: Notice["tone"]): number;
  dismiss(id: number): void;
}
const NotifyContext = createContext<NotifyContextValue | null>(null);
let nextId = 1;

/** Provider is app-owned; no module-level DOM or Studio state. */
export function NotifyProvider({ children }: { children: ReactNode }) {
  const [notices, setNotices] = useState<Notice[]>([]);
  const notify = useCallback((message: string, tone: Notice["tone"] = "info") => {
    const id = nextId++;
    setNotices((items) => [...items, { id, message, tone }]);
    return id;
  }, []);
  const dismiss = useCallback((id: number) => setNotices((items) => items.filter((x) => x.id !== id)), []);
  const value = useMemo(() => ({ notices, notify, dismiss }), [notices, notify, dismiss]);
  return <NotifyContext.Provider value={value}>{children}</NotifyContext.Provider>;
}

export function useNotify(): NotifyContextValue {
  const context = useContext(NotifyContext);
  if (!context) throw new Error("useNotify requires NotifyProvider");
  return context;
}

/** Host app supplies layout/theme CSS through className. */
export function NotifyHost({ className, label = "Notifications", dismissLabel = "Dismiss notification" }: {
  className?: string; label?: string; dismissLabel?: string;
}) {
  const { notices, dismiss } = useNotify();
  const ui = useShadcnComponents();
  return <div className={cn("flex flex-col gap-2", className)} aria-label={label}>
    {notices.map((notice) => ui ? <ui.Alert key={notice.id} role={notice.tone === "error" ? "alert" : "status"} variant={notice.tone === "error" ? "destructive" : "default"}>
      <ui.AlertDescription>{notice.message}</ui.AlertDescription>
      <ui.AlertAction><ui.Button type="button" variant="ghost" size="sm" aria-label={dismissLabel} onClick={() => dismiss(notice.id)}><X size={16} aria-hidden="true" /></ui.Button></ui.AlertAction>
    </ui.Alert> : <div key={notice.id} role={notice.tone === "error" ? "alert" : "status"} className="flex items-center gap-2 rounded-md border border-border bg-background p-3 text-foreground">
      <span>{notice.message}</span>
      <button type="button" aria-label={dismissLabel} onClick={() => dismiss(notice.id)}><X size={16} aria-hidden="true" /></button>
    </div>)}
  </div>;
}

export function AsyncStatus({ busy, error, children, loadingLabel = "Loading…" }: {
  busy: boolean; error?: string | null; children: ReactNode; loadingLabel?: string;
}) {
  const ui = useShadcnComponents();
  if (busy) return <div role="status" aria-busy="true" aria-label={loadingLabel}>
    {ui ? <ui.Skeleton className="h-6 w-full" /> : loadingLabel}
  </div>;
  if (error) return ui ? <ui.Alert variant="destructive" role="alert"><ui.AlertDescription>{error}</ui.AlertDescription></ui.Alert> : <div role="alert">{error}</div>;
  return <>{children}</>;
}
