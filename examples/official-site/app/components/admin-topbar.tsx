"use client";

import { useState, type MouseEvent } from "react";
import { admin_api as api } from "../lib/admin-client";

type AdminTopbarProps = { section: string; dashboard?: boolean; dirty?: boolean };

export function AdminTopbar({ section, dashboard = false, dirty = false }: AdminTopbarProps) {
  const [loggingOut, setLoggingOut] = useState(false);
  function guardLeave(event: MouseEvent<HTMLAnchorElement>) {
    if (dirty && !window.confirm("当前页面有未保存修改，确定离开吗？")) event.preventDefault();
  }
  async function logout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try { await api.post("/api/admin/logout"); }
    finally { window.location.assign("/admin/login"); }
  }

  return <header className="admin-topbar">
    <a className="admin-brand" href={dashboard ? "/" : "/admin"} onClick={guardLeave}>S<span>.</span> SindreJS <small>{section}</small></a>
    <div className="admin-topbar-meta">
      {dashboard && <><span className="admin-live-dot" /> 本地工作台 <a href="/">返回官网</a></>}
      {!dashboard && <a href="/admin" onClick={guardLeave}>返回工作台</a>}
      <button className="admin-logout" onClick={() => void logout()} disabled={loggingOut}>{loggingOut ? "正在退出…" : "退出登录"}</button>
    </div>
  </header>;
}
