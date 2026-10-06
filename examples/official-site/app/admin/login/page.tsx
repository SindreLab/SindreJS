"use client";

import { FormEvent, useEffect, useState } from "react";
import { ArrowRight, LockKeyhole } from "lucide-react";
import { admin_error_message, admin_login_api } from "../../lib/admin-client";
import { safe_admin_next } from "../../lib/admin-next";

export default function AdminLoginPage() {
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [nextPath, setNextPath] = useState("/admin");

  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get("error");
    setNextPath(safe_admin_next(new URLSearchParams(window.location.search).get("next")));
    if (code === "invalid") setError("账号或密码不正确");
    if (code === "expired") setError("登录已过期，请重新登录");
    if (code === "config") setError("生产环境登录配置不完整");
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setLoading(true); setError(null);
    try {
      await admin_login_api.post("/api/admin/login", { username, password, next: nextPath });
      window.location.assign(nextPath);
      return;
    } catch (reason) {
      setError(admin_error_message(reason, "登录"));
    } finally {
      setLoading(false);
    }
  }

  return <main className="admin-login-shell"><section className="admin-login-card">
    <div className="admin-login-mark"><LockKeyhole size={20} /></div><span className="admin-kicker">SINDREJS ADMIN</span>
    <h1>进入工作台</h1><p>登录后管理文章、3D 素材和模块运行记录。</p>
    <form action="/api/admin/login" method="post" onSubmit={submit} className="admin-login-form">
      <label>账号<input name="username" maxLength={128} value={username} onChange={(event) => setUsername(event.target.value)} autoComplete="username" required /></label>
      <label>密码<input name="password" maxLength={1024} value={password} onChange={(event) => setPassword(event.target.value)} type="password" autoComplete="current-password" required /></label>
      <input type="hidden" name="next" value={nextPath} />
      {error && <div className="admin-login-error" role="alert">{error}</div>}
      <button className="admin-primary" disabled={loading}>{loading ? "正在登录…" : "登录工作台"} <ArrowRight size={15} /></button>
    </form><small>{process.env.NODE_ENV === "development" ? "本地演示默认账号：admin / sindrejs-dev；" : "生产环境不会接受默认账号；"}部署时请同时设置 SINDREJS_ADMIN_PASSWORD 和 SINDREJS_ADMIN_SECRET。</small>
  </section></main>;
}
