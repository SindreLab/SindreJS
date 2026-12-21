"use client";

import { useEffect, type ReactNode } from "react";
import { useShadcnComponents } from "./shadcn.js";

export { SindreUIProvider } from "./shadcn.js";
export type { ShadcnComponents } from "./shadcn.js";
export { PageHeader } from "./page_header.js";
export type { PageHeaderProps } from "./page_header.js";

/** Warns before leaving a page while an editor still has unsaved changes. */
export function use_beforeunload(enabled: boolean, message = "") {
  useEffect(() => {
    if (!enabled) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = message;
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [enabled, message]);
}

/** Confirms same-origin link navigation while an editor has unsaved changes. */
export function use_navigation_guard(enabled: boolean, message = "当前页面有未保存修改，确定离开吗？") {
  useEffect(() => {
    if (!enabled) return;
    const guard = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const target = event.target;
      if (!(target instanceof Element)) return;
      const anchor = target.closest("a");
      if (!anchor || anchor.target === "_blank" || anchor.hasAttribute("download")) return;
      const href = anchor.getAttribute("href");
      if (!href || href.startsWith("#")) return;
      const url = new URL(anchor.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      if (!window.confirm(message)) { event.preventDefault(); event.stopPropagation(); }
    };
    document.addEventListener("click", guard, true);
    return () => document.removeEventListener("click", guard, true);
  }, [enabled, message]);
}

/** Combines browser-close and same-origin navigation protection for editors. */
export function use_unsaved_changes_guard(enabled: boolean, message = "当前页面有未保存修改，确定离开吗？") {
  use_beforeunload(enabled, message);
  use_navigation_guard(enabled, message);
}

export function AsyncStatus({ busy, error, children, loadingLabel = "Loading…" }: {
  busy: boolean; error?: string | null; children: ReactNode; loadingLabel?: string;
}) {
  const ui = useShadcnComponents();
  if (busy) return <div role="status" aria-busy="true" aria-label={loadingLabel}>
    {ui ? <ui.Skeleton data-sindre-part="skeleton" aria-hidden="true" className="h-6 w-full" /> : loadingLabel}
  </div>;
  if (error) return ui ? <ui.Alert variant="destructive" role="alert"><ui.AlertDescription>{error}</ui.AlertDescription></ui.Alert> : <div role="alert">{error}</div>;
  return <>{children}</>;
}
