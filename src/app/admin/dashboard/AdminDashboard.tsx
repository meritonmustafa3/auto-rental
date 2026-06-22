"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { BrandLogo } from "@/components/BrandLogo";
import type { OverviewData } from "@/lib/overview";
import { AdminTab } from "@/components/admin/AdminUi";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { OverviewPanel } from "@/components/admin/OverviewPanel";
import { FleetPanel } from "@/components/admin/FleetPanel";
import { MaintenancePanel } from "@/components/admin/MaintenancePanel";
import { CustomersPanel } from "@/components/admin/CustomersPanel";
import { ContractsPanel } from "@/components/admin/ContractsPanel";
import { BookingsPanel } from "@/components/admin/BookingsPanel";

export function AdminDashboard({ initialData }: { initialData: OverviewData }) {
  const router = useRouter();
  const [tab, setTab] = useState<AdminTab>("overview");
  const [data, setData] = useState(initialData);

  async function refreshData() {
    const res = await fetch("/api/admin/overview");
    if (res.status === 401) {
      router.push("/admin/login");
      return;
    }
    setData(await res.json());
  }

  async function handleLogout() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/admin/login");
  }

  return (
    <div className="min-h-screen">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-[1680px] items-center justify-between px-3 sm:px-4 lg:px-5 py-4">
          <div>
            <BrandLogo href="/" variant="default" />
            <p className="text-xs text-muted">Admin Dashboard</p>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/" className="text-sm text-muted transition hover:text-foreground">
              View site
            </Link>
            <button
              onClick={handleLogout}
              className="rounded-lg border border-border px-4 py-2 text-sm transition hover:border-red-500/50 hover:text-red-400"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-[1680px] flex-col gap-4 px-3 py-6 sm:px-4 lg:flex-row lg:gap-5 lg:px-5 lg:py-8">
        <AdminSidebar
          active={tab}
          onChange={setTab}
          badges={{
            maintenance: data.stats.maintenanceUnits,
            bookings: data.stats.pendingBookings,
          }}
        />

        <main className="min-w-0 flex-1">
          {tab === "overview" && (
            <OverviewPanel stats={data.stats} cars={data.cars} onRefresh={refreshData} />
          )}
          {tab === "fleet" && <FleetPanel cars={data.cars} onRefresh={refreshData} />}
          {tab === "maintenance" && (
            <MaintenancePanel cars={data.cars} onRefresh={refreshData} />
          )}
          {tab === "customers" && (
            <CustomersPanel
              customers={data.customers}
              contracts={data.contracts}
              bookings={data.bookings}
              cars={data.cars}
              onRefresh={refreshData}
            />
          )}
          {tab === "contracts" && (
            <ContractsPanel
              contracts={data.contracts}
              customers={data.customers}
              cars={data.cars}
              onRefresh={refreshData}
            />
          )}
          {tab === "bookings" && (
            <BookingsPanel bookings={data.bookings} onRefresh={refreshData} />
          )}
        </main>
      </div>
    </div>
  );
}
