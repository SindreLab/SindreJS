import { create_fixed_window_limiter, read_json_request } from "sindrejs/general";
import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { ADMIN_COOKIE, admin_session_max_age, create_admin_session } from "../../../lib/admin-auth";
import { safe_admin_next } from "../../../lib/admin-next";

export const runtime = "nodejs";

const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILURES = 5;
const MAX_REQUEST_BYTES = 16_000;
const failures = create_fixed_window_limiter<string>({ max: MAX_FAILURES, window_ms: WINDOW_MS });

function noStore(response: Response) {
  response.headers.set("Cache-Control", "no-store");
  return response;
}

function clientKey(request: Request) {
  if (process.env.SINDREJS_TRUST_PROXY !== "1") return "direct-client";
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
    || request.headers.get("x-real-ip")
    || "unknown";
}

function same_secret(actual: string, expected: string) {
  const actualBytes = Buffer.from(actual);
  const expectedBytes = Buffer.from(expected);
  return actualBytes.length === expectedBytes.length && timingSafeEqual(actualBytes, expectedBytes);
}

export async function POST(request: Request) {
  const key = clientKey(request);
  const currentLimit = failures.check(key);
  if (currentLimit.limited) {
    const retryAfter = Math.max(1, Math.ceil(currentLimit.retry_after_ms / 1000));
    return noStore(Response.json({ error: "登录失败次数过多，请稍后重试" }, { status: 429, headers: { "Retry-After": String(retryAfter) } }));
  }
  const jsonRequest = request.headers.get("content-type")?.includes("application/json") ?? false;
  let requestErrorStatus: 400 | 413 | 422 | undefined;
  const body = jsonRequest
    ? await read_json_request<{ username?: string; password?: string; next?: string }>(request, { maxBytes: MAX_REQUEST_BYTES }).then((result) => {
      if (result.ok) return result.value;
      requestErrorStatus = result.status;
      return null;
    })
    : await request.text().then((raw) => {
      if (new TextEncoder().encode(raw).byteLength > MAX_REQUEST_BYTES) { requestErrorStatus = 413; return null; }
      try {
        const form = new URLSearchParams(raw);
        return { username: form.get("username") ?? "", password: form.get("password") ?? "", next: form.get("next") ?? "" };
      } catch { return null; }
    });
  if (requestErrorStatus === 413) return noStore(Response.json({ error: "登录请求不能超过 16 KB" }, { status: 413 }));
  if (!body) return noStore(Response.json({ error: "登录请求格式无效" }, { status: 422 }));
  const username = typeof body?.username === "string" ? body.username : "";
  const password = typeof body?.password === "string" ? body.password : "";
  const next = safe_admin_next(body?.next);
  const configuredPassword = process.env.SINDREJS_ADMIN_PASSWORD;
  const configuredSecret = process.env.SINDREJS_ADMIN_SECRET;
  if (process.env.NODE_ENV === "production" && (!configuredPassword || !configuredSecret)) {
    return noStore(jsonRequest ? Response.json({ error: "生产环境必须同时设置 SINDREJS_ADMIN_PASSWORD 和 SINDREJS_ADMIN_SECRET" }, { status: 503 }) : NextResponse.redirect(new URL(`/admin/login?error=config${next === "/admin" ? "" : `&next=${encodeURIComponent(next)}`}`, request.url), 303));
  }
  const expectedPassword = configuredPassword || "sindrejs-dev";
  if (username.length > 128 || password.length > 1024 || username !== "admin" || !same_secret(password, expectedPassword)) {
    failures.record(key);
    return noStore(jsonRequest ? Response.json({ error: "账号或密码不正确" }, { status: 401 }) : NextResponse.redirect(new URL(`/admin/login?error=invalid${next === "/admin" ? "" : `&next=${encodeURIComponent(next)}`}`, request.url), 303));
  }
  failures.reset(key);
  const response = jsonRequest ? NextResponse.json({ success: true, next }) : NextResponse.redirect(new URL(next, request.url), 303);
  response.headers.set("Cache-Control", "no-store");
  response.cookies.set(ADMIN_COOKIE, create_admin_session(), {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production",
    path: "/", maxAge: admin_session_max_age,
  });
  return response;
}
