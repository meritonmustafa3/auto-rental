"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import type { Booking, CarWithDisplay, Contract, Customer } from "@/lib/types";
import {
  getCustomerHistory,
  getCustomerHistoryStats,
  type CustomerHistoryEntry,
} from "@/lib/customer-history";
import { formatRentalDateTime } from "@/lib/datetime";
import { Field, PanelCard, buttonGhost, buttonPrimary, inputClass, statusBadge } from "./AdminUi";

const emptyForm = { name: "", email: "", phone: "", notes: "" };

export function CustomersPanel({
  customers,
  contracts,
  bookings,
  cars,
  onRefresh,
}: {
  customers: Customer[];
  contracts: Contract[];
  bookings: Booking[];
  cars: CarWithDisplay[];
  onRefresh: () => void;
}) {
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(false);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const carImages = useMemo(
    () => new Map(cars.map((car) => [car.id, car.image])),
    [cars]
  );

  const historyByCustomer = useMemo(() => {
    const map = new Map<string, CustomerHistoryEntry[]>();
    for (const customer of customers) {
      map.set(customer.id, getCustomerHistory(customer, contracts, bookings));
    }
    return map;
  }, [customers, contracts, bookings]);

  const selectedCustomer = customers.find((c) => c.id === selectedCustomerId) ?? null;
  const selectedHistory = selectedCustomer
    ? (historyByCustomer.get(selectedCustomer.id) ?? [])
    : [];
  const selectedStats = getCustomerHistoryStats(selectedHistory);

  const filteredCustomers = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return customers;

    return customers.filter((customer) => {
      const haystack = [
        customer.name,
        customer.email,
        customer.phone,
        customer.notes,
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [customers, search]);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    await fetch("/api/admin/customers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setForm(emptyForm);
    setShowForm(false);
    setLoading(false);
    onRefresh();
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this customer?")) return;
    await fetch(`/api/admin/customers/${id}`, { method: "DELETE" });
    if (selectedCustomerId === id) setSelectedCustomerId(null);
    onRefresh();
  }

  if (selectedCustomer) {
    return (
      <CustomerDetailView
        customer={selectedCustomer}
        history={selectedHistory}
        stats={selectedStats}
        carImages={carImages}
        onBack={() => setSelectedCustomerId(null)}
        onDelete={() => handleDelete(selectedCustomer.id)}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-[family-name:var(--font-syne)] text-2xl font-bold">Customers</h2>
          <p className="mt-1 text-sm text-muted">
            Search customers or tap View to see their full rental history.
          </p>
        </div>
        <button onClick={() => setShowForm((v) => !v)} className={buttonPrimary}>
          {showForm ? "Cancel" : "+ Add customer"}
        </button>
      </div>

      {showForm && (
        <PanelCard>
          <form onSubmit={handleAdd} className="grid gap-4 md:grid-cols-2">
            <Field label="Full name">
              <input className={inputClass} required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </Field>
            <Field label="Email">
              <input className={inputClass} type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </Field>
            <Field label="Phone">
              <input className={inputClass} required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </Field>
            <Field label="Notes">
              <input className={inputClass} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Regular client, company, etc." />
            </Field>
            <div className="md:col-span-2">
              <button type="submit" disabled={loading} className={buttonPrimary}>{loading ? "Saving..." : "Save customer"}</button>
            </div>
          </form>
        </PanelCard>
      )}

      {customers.length > 0 && (
        <PanelCard>
          <Field label="Search customers">
            <input
              className={inputClass}
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Name, email, phone, or notes..."
            />
          </Field>
          <p className="mt-2 text-xs text-muted">
            {filteredCustomers.length} of {customers.length} customer
            {customers.length === 1 ? "" : "s"}
          </p>
        </PanelCard>
      )}

      {customers.length === 0 ? (
        <PanelCard className="text-center text-muted">No customers saved yet.</PanelCard>
      ) : filteredCustomers.length === 0 ? (
        <PanelCard className="text-center text-muted">
          No customers match &ldquo;{search}&rdquo;.
        </PanelCard>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filteredCustomers.map((customer) => {
            const history = historyByCustomer.get(customer.id) ?? [];
            const rentalCount = history.filter((entry) => entry.kind === "contract").length;

            return (
              <PanelCard key={customer.id}>
                <button
                  type="button"
                  onClick={() => setSelectedCustomerId(customer.id)}
                  className="group w-full text-left"
                >
                  <h3 className="font-[family-name:var(--font-syne)] text-lg font-bold transition group-hover:text-accent">
                    {customer.name}
                  </h3>
                </button>
                <p className="mt-2 text-sm text-muted">{customer.email}</p>
                <p className="text-sm text-muted">{customer.phone}</p>
                {customer.notes && <p className="mt-2 text-xs text-muted">{customer.notes}</p>}
                <p className="mt-3 text-xs font-medium text-accent">
                  {rentalCount} rental{rentalCount === 1 ? "" : "s"} on record
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    onClick={() => setSelectedCustomerId(customer.id)}
                    className={buttonPrimary}
                  >
                    View
                  </button>
                  <button
                    onClick={() => handleDelete(customer.id)}
                    className={`${buttonGhost} hover:border-red-500/50 hover:text-red-400`}
                  >
                    Delete
                  </button>
                </div>
              </PanelCard>
            );
          })}
        </div>
      )}
    </div>
  );
}

function CustomerDetailView({
  customer,
  history,
  stats,
  carImages,
  onBack,
  onDelete,
}: {
  customer: Customer;
  history: CustomerHistoryEntry[];
  stats: ReturnType<typeof getCustomerHistoryStats>;
  carImages: Map<string, string>;
  onBack: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <button onClick={onBack} className={`${buttonGhost} mb-4`}>
            ← Back to customers
          </button>
          <h2 className="font-[family-name:var(--font-syne)] text-2xl font-bold">{customer.name}</h2>
          <p className="mt-1 text-sm text-muted">{customer.email} · {customer.phone}</p>
          {customer.notes && <p className="mt-2 text-sm text-muted">{customer.notes}</p>}
        </div>
        <button
          onClick={onDelete}
          className={`${buttonGhost} hover:border-red-500/50 hover:text-red-400`}
        >
          Delete customer
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <PanelCard>
          <p className="text-sm text-muted">Total rentals</p>
          <p className="mt-1 font-[family-name:var(--font-syne)] text-3xl font-bold text-accent">
            {stats.totalRentals}
          </p>
        </PanelCard>
        <PanelCard>
          <p className="text-sm text-muted">Active now</p>
          <p className="mt-1 font-[family-name:var(--font-syne)] text-3xl font-bold text-blue-400">
            {stats.activeRentals}
          </p>
        </PanelCard>
        <PanelCard>
          <p className="text-sm text-muted">Completed</p>
          <p className="mt-1 font-[family-name:var(--font-syne)] text-3xl font-bold text-green-400">
            {stats.completedRentals}
          </p>
        </PanelCard>
        <PanelCard>
          <p className="text-sm text-muted">Total spent</p>
          <p className="mt-1 font-[family-name:var(--font-syne)] text-3xl font-bold">
            €{stats.totalSpent}
          </p>
        </PanelCard>
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-medium uppercase tracking-wider text-accent">
            Rental history
          </h3>
          <span className="text-xs text-muted">
            {history.length} record{history.length === 1 ? "" : "s"}
            {stats.websiteRequests > 0
              ? ` · ${stats.websiteRequests} website request${stats.websiteRequests === 1 ? "" : "s"}`
              : ""}
          </span>
        </div>

        {history.length === 0 ? (
          <PanelCard className="text-center text-muted">
            No rentals yet — this customer has not rented from you.
          </PanelCard>
        ) : (
          history.map((entry) => (
            <PanelCard key={`${entry.kind}-${entry.id}`} className="overflow-hidden !p-0">
              <div className="flex flex-col gap-4 p-4 md:flex-row md:items-center">
                {carImages.get(entry.carId) && (
                  <div className="relative h-20 w-28 shrink-0 overflow-hidden rounded-lg">
                    <Image
                      src={carImages.get(entry.carId)!}
                      alt={entry.carName}
                      fill
                      className="object-cover"
                      sizes="112px"
                    />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="font-[family-name:var(--font-syne)] text-lg font-bold">
                      {entry.carName}
                    </h4>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs capitalize ${statusBadge[entry.status]}`}>
                      {entry.status}
                    </span>
                    <span className="rounded-full border border-border px-2.5 py-0.5 text-xs text-muted">
                      {entry.kind === "contract" ? "Contract" : "Website request"}
                    </span>
                  </div>
                  <p className="mt-2 text-sm">
                    {formatRentalDateTime(entry.pickupDate)} → {formatRentalDateTime(entry.returnDate)}
                  </p>
                  {entry.kmDriven !== null && (
                    <p className="mt-1 text-xs text-muted">
                      +{entry.kmDriven.toLocaleString()} km driven
                    </p>
                  )}
                  {entry.notes && (
                    <p className="mt-1 text-xs text-muted">{entry.notes}</p>
                  )}
                </div>
                <div className="text-right">
                  <p className="font-[family-name:var(--font-syne)] text-2xl font-bold text-accent">
                    €{entry.totalPrice}
                  </p>
                  <p className="text-xs text-muted">
                    {new Date(entry.createdAt).toLocaleDateString(undefined, { dateStyle: "medium" })}
                  </p>
                </div>
              </div>
            </PanelCard>
          ))
        )}
      </div>
    </div>
  );
}
