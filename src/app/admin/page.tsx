import { redirect } from "next/navigation";
import { isAdminAuthenticated } from "@/lib/auth";

export default async function AdminPage() {
  const isAuth = await isAdminAuthenticated();
  redirect(isAuth ? "/admin/dashboard" : "/admin/login");
}
