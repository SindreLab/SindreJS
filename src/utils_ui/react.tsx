"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";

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
  return <div className={className} aria-label={label}>
    {notices.map((notice) => <div key={notice.id} role={notice.tone === "error" ? "alert" : "status"}>
      <span>{notice.message}</span>
      <button type="button" aria-label={dismissLabel} onClick={() => dismiss(notice.id)}>×</button>
    </div>)}
  </div>;
}

export function AsyncStatus({ busy, error, children, loadingLabel = "Loading…" }: {
  busy: boolean; error?: string | null; children: ReactNode; loadingLabel?: string;
}) {
  if (busy) return <div role="status" aria-busy="true">{loadingLabel}</div>;
  if (error) return <div role="alert">{error}</div>;
  return <>{children}</>;
}
