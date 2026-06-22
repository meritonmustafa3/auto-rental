"use client";

import type { ReactNode } from "react";

export type AdminTab =
  | "overview"
  | "fleet"
  | "maintenance"
  | "customers"
  | "contracts"
  | "bookings";

export function PanelCard({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-2xl border border-border bg-surface p-5 ${className}`}>{children}</div>
  );
}

export function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label className="mb-1.5 block text-xs font-medium text-muted">{label}</label>
      {children}
    </div>
  );
}

export const inputClass =
  "w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm";

export const buttonPrimary =
  "rounded-xl bg-accent px-4 py-2.5 text-sm font-medium text-white transition hover:bg-accent-hover disabled:opacity-50";

export const buttonGhost =
  "rounded-xl border border-border px-4 py-2.5 text-sm transition hover:border-accent hover:text-accent";

export const statusBadge: Record<string, string> = {
  available: "bg-green-500/20 text-green-400",
  rented: "bg-blue-500/20 text-blue-400",
  reserved: "bg-purple-500/20 text-purple-400",
  maintenance: "bg-orange-500/20 text-orange-400",
  active: "bg-blue-500/20 text-blue-400",
  completed: "bg-green-500/20 text-green-400",
  cancelled: "bg-red-500/20 text-red-400",
  pending: "bg-yellow-500/20 text-yellow-400",
  accepted: "bg-green-500/20 text-green-400",
  rejected: "bg-red-500/20 text-red-400",
};
