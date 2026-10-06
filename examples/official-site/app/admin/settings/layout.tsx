import { redirect } from "next/navigation";
import { admin_login_path, is_admin_request } from "../../lib/admin-auth";

export default async function SettingsLayout({ children }: Readonly<{ children: React.ReactNode }>) { if (!(await is_admin_request())) redirect(await admin_login_path("/admin/settings")); return children; }
