"use client";

import { get_http_client, HttpError } from "sindrejs/general";

export const admin_api = get_http_client({
  baseURL: "/",
  timeout: 8000,
  onError: (error) => {
    if (error.status === 401 && typeof window !== "undefined") {
      const next = `${window.location.pathname}${window.location.search}`;
      const query = new URLSearchParams({ error: "expired" });
      if (next !== "/admin") query.set("next", next);
      window.location.assign(`/admin/login?${query}`);
    }
  },
});

export const admin_login_api = get_http_client({ baseURL: "/", timeout: 8000 });

export function admin_error_message(error: unknown, action: string) {
  if (!(error instanceof HttpError)) return `${action}失败：无法连接后台`;
  try {
    const body = JSON.parse(error.body) as { error?: unknown };
    if (typeof body.error === "string" && body.error) return `${action}失败：${body.error}`;
  } catch {
    // Use the status for non-JSON responses.
  }
  const retryAfter = error.headers["retry-after"];
  if (retryAfter && /^\d+$/.test(retryAfter)) return `${action}失败：请在 ${retryAfter} 秒后重试`;
  return `${action}失败：HTTP ${error.status}`;
}
