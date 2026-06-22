import { redirect } from "next/navigation";
import { isAdminAuthenticated } from "@/lib/auth";
import { getOverviewData } from "@/lib/overview";
import { AdminDashboard } from "./AdminDashboard";

export default async function AdminDashboardPage() {
  const isAuth = await isAdminAuthenticated();
  if (!isAuth) {
    redirect("/admin/login");
  }

  const initialData = await getOverviewData();
  return <AdminDashboard initialData={initialData} />;
}
