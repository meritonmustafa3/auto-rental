"use client";

import type { AdminTab } from "./AdminUi";

const navItems: { id: AdminTab; label: string; description: string }[] = [
  { id: "overview", label: "Overview", description: "Business snapshot" },
  { id: "fleet", label: "Fleet", description: "Models & pricing" },
  { id: "maintenance", label: "Maintenance", description: "Service & repairs" },
  { id: "customers", label: "Customers", description: "Saved contacts" },
  { id: "contracts", label: "Contracts", description: "Active rentals" },
  { id: "bookings", label: "Requests", description: "Website bookings" },
];

export function AdminSidebar({
  active,
  onChange,
  badges,
}: {
  active: AdminTab;
  onChange: (tab: AdminTab) => void;
  badges?: Partial<Record<AdminTab, number>>;
}) {
  return (
    <aside className="w-full shrink-0 lg:w-44 xl:w-52">
      <nav className="space-y-0.5 rounded-2xl border border-border bg-surface p-1.5 lg:sticky lg:top-24">
        {navItems.map((item) => {
          const badge = badges?.[item.id];
          const isActive = active === item.id;

          return (
            <button
              key={item.id}
              onClick={() => onChange(item.id)}
              className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left transition xl:px-3 xl:py-2.5 ${
                isActive
                  ? "bg-accent text-white"
                  : "text-muted hover:bg-background hover:text-foreground"
              }`}
            >
              <span className="min-w-0">
                <span className="block text-sm font-medium">{item.label}</span>
                <span
                  className={`hidden text-[11px] xl:block ${
                    isActive ? "text-white/70" : "text-muted/80"
                  }`}
                >
                  {item.description}
                </span>
              </span>
              {badge !== undefined && badge > 0 && (
                <span
                  className={`ml-2 rounded-full px-2 py-0.5 text-xs font-semibold ${
                    isActive ? "bg-white/20 text-white" : "bg-accent/20 text-accent"
                  }`}
                >
                  {badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </aside>
  );
}
