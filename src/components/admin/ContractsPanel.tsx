"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import type { CarWithDisplay, Contract, Customer } from "@/lib/types";
import { calculateRentalDays, calculateTotalPrice } from "@/lib/cars";
import { groupActiveContractsByReturnDay, sortContractsByReturnDate } from "@/lib/contracts-sort";
import {
  DEFAULT_PICKUP_TIME,
  DEFAULT_RETURN_TIME,
  formatRentalDateTime,
  formatRentalDuration,
  formatReturnCountdown,
  formatTimeLabel,
  getLocalToday,
  RENTAL_TIME_OPTIONS,
  toStorageDatetime,
} from "@/lib/datetime";
import { DateInput } from "../DateInput";
import {
  Field,
  PanelCard,
  buttonGhost,
  buttonPrimary,
  inputClass,
  statusBadge,
} from "./AdminUi";

const emptyNewCustomer = { name: "", email: "", phone: "", notes: "" };

export function ContractsPanel({
  contracts,
  customers,
  cars,
  onRefresh,
}: {
  contracts: Contract[];
  customers: Customer[];
  cars: CarWithDisplay[];
  onRefresh: () => void;
}) {
  const [showForm, setShowForm] = useState(false);
  const [customerMode, setCustomerMode] = useState<"existing" | "new">("existing");
  const [customerId, setCustomerId] = useState("");
  const [newCustomer, setNewCustomer] = useState(emptyNewCustomer);
  const [carId, setCarId] = useState("");
  const [pickupDate, setPickupDate] = useState("");
  const [pickupTime, setPickupTime] = useState(DEFAULT_PICKUP_TIME);
  const [returnDate, setReturnDate] = useState("");
  const [returnTime, setReturnTime] = useState(DEFAULT_RETURN_TIME);
  const [notes, setNotes] = useState("");
  const [pricePerDayInput, setPricePerDayInput] = useState("");
  const [pricePerDayTouched, setPricePerDayTouched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [completingContract, setCompletingContract] = useState<Contract | null>(null);
  const [referenceNow] = useState(() => Date.now());
  const todayYmd = useMemo(() => getLocalToday(), []);

  const selectableCars = cars.filter((c) => c.maintenanceUnits < c.totalUnits);

  const carImages = useMemo(
    () => new Map(cars.map((car) => [car.id, car.image])),
    [cars]
  );

  const returnSections = useMemo(
    () => groupActiveContractsByReturnDay(contracts, carImages, todayYmd),
    [contracts, carImages, todayYmd]
  );

  const dayCounts = useMemo(() => {
    const counts = {
      overdue: 0,
      today: 0,
      tomorrow: 0,
      dayAfter: 0,
      later: 0,
    };
    for (const section of returnSections) {
      counts[section.id] = section.totalCount;
    }
    return counts;
  }, [returnSections]);

  const activeTotal = useMemo(
    () => returnSections.reduce((sum, section) => sum + section.totalCount, 0),
    [returnSections]
  );

  const closedContracts = useMemo(
    () =>
      sortContractsByReturnDate(
        contracts.filter((c) => c.status !== "active")
      ).reverse(),
    [contracts]
  );

  const preview = useMemo(() => {
    const car = cars.find((c) => c.id === carId);
    if (!car || !pickupDate || !returnDate) return null;
    const period = { pickupDate, pickupTime, returnDate, returnTime };
    const days = calculateRentalDays(period);
    if (days <= 0) return null;
    const returnIso = toStorageDatetime(returnDate, returnTime);
    return {
      days,
      catalogPricePerDay: car.pricePerDay,
      catalogTotal: calculateTotalPrice(car.pricePerDay, period),
      returnIso,
    };
  }, [cars, carId, pickupDate, pickupTime, returnDate, returnTime]);

  const defaultPricePerDay = preview ? String(preview.catalogPricePerDay) : "";
  const displayPricePerDay = pricePerDayTouched ? pricePerDayInput : defaultPricePerDay;

  const effectivePricePerDay = useMemo(() => {
    const parsed = Number(displayPricePerDay);
    if (displayPricePerDay !== "" && Number.isFinite(parsed) && parsed >= 0) {
      return parsed;
    }
    return preview?.catalogPricePerDay ?? null;
  }, [displayPricePerDay, preview]);

  const effectiveTotal = useMemo(() => {
    if (effectivePricePerDay === null || preview === null) return null;
    const period = { pickupDate, pickupTime, returnDate, returnTime };
    return calculateTotalPrice(effectivePricePerDay, period);
  }, [effectivePricePerDay, preview, pickupDate, pickupTime, returnDate, returnTime]);

  const willComplete =
    preview !== null && preview.returnIso < new Date().toISOString();

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      let resolvedCustomerId = customerId;

      if (customerMode === "new") {
        const customerRes = await fetch("/api/admin/customers", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(newCustomer),
        });
        const customerData = await customerRes.json();
        if (!customerRes.ok) {
          throw new Error(customerData.error || "Failed to save new customer");
        }
        resolvedCustomerId = customerData.id;
      }

      const res = await fetch("/api/admin/contracts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerId: resolvedCustomerId,
          carId,
          pickupDate: toStorageDatetime(pickupDate, pickupTime),
          returnDate: toStorageDatetime(returnDate, returnTime),
          notes,
          pricePerDay: effectivePricePerDay ?? undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create contract");
      setShowForm(false);
      setCustomerMode("existing");
      setCustomerId("");
      setNewCustomer(emptyNewCustomer);
      setNotes("");
      setPickupDate("");
      setReturnDate("");
      setPricePerDayInput("");
      setPricePerDayTouched(false);
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create contract");
    } finally {
      setLoading(false);
    }
  }

  async function updateStatus(id: string, status: "cancelled") {
    await fetch(`/api/admin/contracts/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    onRefresh();
  }

  async function completeContract(id: string, kmAtReturn: number) {
    const res = await fetch(`/api/admin/contracts/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "completed", kmAtReturn }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Failed to complete contract");
    setCompletingContract(null);
    onRefresh();
  }

  const carMileageById = useMemo(
    () => new Map(cars.map((car) => [car.id, car.mileageKm])),
    [cars]
  );

  const canSubmit =
    customerMode === "existing"
      ? Boolean(customerId)
      : Boolean(newCustomer.name.trim() && newCustomer.email.trim() && newCustomer.phone.trim());

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-[family-name:var(--font-syne)] text-2xl font-bold">Contracts</h2>
          <p className="mt-1 text-sm text-muted">
            Active rentals split by return day — today, tomorrow, and the day after — with unit counts.
          </p>
        </div>
        <button onClick={() => setShowForm((v) => !v)} className={buttonPrimary}>
          {showForm ? "Cancel" : "+ New contract"}
        </button>
      </div>

      {showForm && (
        <PanelCard>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="rounded-xl border border-accent/20 bg-accent/5 px-4 py-3 text-sm text-muted">
              You can pick <span className="text-accent">past dates</span> to record a rental you already gave out.
              If the return date is in the past, the contract is saved as completed automatically.
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-3 rounded-xl border border-border p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs uppercase tracking-wider text-accent">Customer</p>
                  <div className="flex rounded-lg border border-border p-0.5 text-xs">
                    <button
                      type="button"
                      onClick={() => setCustomerMode("existing")}
                      className={`rounded-md px-2.5 py-1 transition ${
                        customerMode === "existing"
                          ? "bg-accent text-white font-medium"
                          : "text-muted hover:text-foreground"
                      }`}
                    >
                      Existing
                    </button>
                    <button
                      type="button"
                      onClick={() => setCustomerMode("new")}
                      className={`rounded-md px-2.5 py-1 transition ${
                        customerMode === "new"
                          ? "bg-accent text-white font-medium"
                          : "text-muted hover:text-foreground"
                      }`}
                    >
                      New client
                    </button>
                  </div>
                </div>

                {customerMode === "existing" ? (
                  <>
                    <select
                      className={inputClass}
                      required={customerMode === "existing"}
                      value={customerId}
                      onChange={(e) => setCustomerId(e.target.value)}
                    >
                      <option value="">Select customer</option>
                      {customers.map((c) => (
                        <option key={c.id} value={c.id}>{c.name} · {c.phone}</option>
                      ))}
                    </select>
                    {customers.length === 0 && (
                      <p className="text-xs text-muted">
                        No saved customers yet — switch to <span className="text-accent">New client</span> to register someone on the spot.
                      </p>
                    )}
                  </>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field label="Full name">
                      <input
                        className={inputClass}
                        required
                        value={newCustomer.name}
                        onChange={(e) => setNewCustomer({ ...newCustomer, name: e.target.value })}
                      />
                    </Field>
                    <Field label="Phone">
                      <input
                        className={inputClass}
                        required
                        value={newCustomer.phone}
                        onChange={(e) => setNewCustomer({ ...newCustomer, phone: e.target.value })}
                      />
                    </Field>
                    <Field label="Email">
                      <input
                        className={inputClass}
                        type="email"
                        required
                        value={newCustomer.email}
                        onChange={(e) => setNewCustomer({ ...newCustomer, email: e.target.value })}
                      />
                    </Field>
                    <Field label="Customer notes">
                      <input
                        className={inputClass}
                        value={newCustomer.notes}
                        onChange={(e) => setNewCustomer({ ...newCustomer, notes: e.target.value })}
                        placeholder="ID number, company, etc."
                      />
                    </Field>
                    <p className="sm:col-span-2 text-xs text-muted">
                      Saved to your customer list automatically when you create this contract.
                    </p>
                  </div>
                )}
              </div>
              <Field label="Car">
                <select
                  className={inputClass}
                  required
                  value={carId}
                  onChange={(e) => {
                    setCarId(e.target.value);
                    setPricePerDayTouched(false);
                    setPricePerDayInput("");
                  }}
                >
                  <option value="">Select car</option>
                  {selectableCars.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.brand} {c.name} · €{c.pricePerDay}/day
                      {c.displayStatus !== "available" ? ` (${c.displayStatus})` : ""}
                    </option>
                  ))}
                </select>
              </Field>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-3 rounded-xl border border-border p-4">
                <p className="text-xs uppercase tracking-wider text-accent">Pickup</p>
                <DateInput id="contract-pickup-date" label="Date" value={pickupDate} onChange={setPickupDate} />
                <Field label="Time">
                  <select className={inputClass} value={pickupTime} onChange={(e) => setPickupTime(e.target.value)}>
                    {RENTAL_TIME_OPTIONS.map((t) => <option key={t} value={t}>{formatTimeLabel(t)}</option>)}
                  </select>
                </Field>
              </div>
              <div className="space-y-3 rounded-xl border border-border p-4">
                <p className="text-xs uppercase tracking-wider text-accent">Return</p>
                <DateInput
                  id="contract-return-date"
                  label="Date"
                  min={pickupDate || undefined}
                  value={returnDate}
                  onChange={setReturnDate}
                />
                <Field label="Time">
                  <select className={inputClass} value={returnTime} onChange={(e) => setReturnTime(e.target.value)}>
                    {RENTAL_TIME_OPTIONS.map((t) => <option key={t} value={t}>{formatTimeLabel(t)}</option>)}
                  </select>
                </Field>
              </div>
            </div>

            {preview && effectiveTotal !== null && effectivePricePerDay !== null && (
              <div className="grid gap-4 md:grid-cols-2">
                <Field label="Daily price (€)">
                  <input
                    className={inputClass}
                    type="number"
                    min="0"
                    step="1"
                    required
                    value={displayPricePerDay}
                    onChange={(e) => {
                      setPricePerDayTouched(true);
                      setPricePerDayInput(e.target.value);
                    }}
                  />
                  <p className="mt-1.5 text-xs text-muted">
                    Catalog rate: €{preview.catalogPricePerDay}/day. Change this for discounts or special deals — clients on the website still see fixed catalog prices.
                  </p>
                </Field>
                <div className="flex flex-col justify-center rounded-xl border border-accent/30 bg-accent/5 px-4 py-3">
                  <p className="text-sm text-muted">
                    {formatRentalDuration(preview.days)} × €{effectivePricePerDay}/day
                  </p>
                  <p className="mt-1 font-[family-name:var(--font-syne)] text-2xl font-bold text-accent">
                    Total €{effectiveTotal}
                  </p>
                  {willComplete && (
                    <p className="mt-1 text-xs text-muted">Will be saved as completed</p>
                  )}
                </div>
              </div>
            )}

            <Field label="Notes">
              <input className={inputClass} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. Lent to friend, cash payment" />
            </Field>

            {error && <p className="text-sm text-red-400">{error}</p>}

            <button type="submit" disabled={loading || !canSubmit} className={buttonPrimary}>
              {loading
                ? customerMode === "new"
                  ? "Saving customer & contract..."
                  : "Creating..."
                : customerMode === "new"
                  ? "Save customer & create contract"
                  : "Create contract"}
            </button>
          </form>
        </PanelCard>
      )}

      <div className="space-y-6">
        {returnSections.length === 0 && closedContracts.length === 0 ? (
          <PanelCard className="text-center text-muted">No contracts yet.</PanelCard>
        ) : (
          <>
            {returnSections.length > 0 && (
              <div className="space-y-6">
                <div className="flex flex-wrap gap-2">
                  {dayCounts.overdue > 0 && (
                    <span className="rounded-full bg-red-500/20 px-3 py-1.5 text-xs font-medium text-red-400">
                      Overdue: {dayCounts.overdue}
                    </span>
                  )}
                  <span className="rounded-full bg-accent px-3 py-1.5 text-xs font-semibold text-white">
                    Today: {dayCounts.today}
                  </span>
                  <span className="rounded-full border border-border px-3 py-1.5 text-xs font-medium">
                    Tomorrow: {dayCounts.tomorrow}
                  </span>
                  <span className="rounded-full border border-border px-3 py-1.5 text-xs font-medium">
                    Day after: {dayCounts.dayAfter}
                  </span>
                  {dayCounts.later > 0 && (
                    <span className="rounded-full border border-border px-3 py-1.5 text-xs font-medium text-muted">
                      Later: {dayCounts.later}
                    </span>
                  )}
                  <span className="rounded-full border border-border px-3 py-1.5 text-xs font-medium text-muted">
                    {activeTotal} active total
                  </span>
                </div>

                {returnSections.map((section) => (
                  <div key={section.id} className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3
                        className={`text-sm font-medium uppercase tracking-wider ${
                          section.id === "overdue"
                            ? "text-red-400"
                            : section.id === "today"
                              ? "text-accent"
                              : "text-muted"
                        }`}
                      >
                        {section.label}
                      </h3>
                      <span className="rounded-full bg-background px-3 py-1 text-xs font-semibold text-foreground">
                        {section.totalCount} returning
                      </span>
                    </div>

                    {section.carGroups.map((group) => (
                      <PanelCard key={`${section.id}-${group.carId}`} className="overflow-hidden !p-0">
                        <div className="flex items-center gap-4 border-b border-border bg-background/40 p-4">
                          {group.image && (
                            <div className="relative h-14 w-20 shrink-0 overflow-hidden rounded-lg">
                              <Image
                                src={group.image}
                                alt={group.carName}
                                fill
                                className="object-cover"
                                sizes="80px"
                              />
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="font-[family-name:var(--font-syne)] text-lg font-bold">
                                {group.carName}
                              </h3>
                              <span className="rounded-full bg-accent/20 px-2.5 py-0.5 text-xs font-semibold text-accent">
                                {group.contracts.length}
                              </span>
                            </div>
                            <p className="text-sm text-muted">
                              {group.contracts.length} unit{group.contracts.length === 1 ? "" : "s"}{" "}
                              · next at {formatRentalDateTime(group.contracts[0].returnDate)}
                            </p>
                          </div>
                          <span
                            className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${
                              section.id === "overdue"
                                ? "bg-red-500/20 text-red-400"
                                : "bg-blue-500/20 text-blue-400"
                            }`}
                          >
                            {formatReturnCountdown(group.contracts[0].returnDate, referenceNow)}
                          </span>
                        </div>

                        <div className="divide-y divide-border">
                          {group.contracts.map((contract) => (
                            <ContractRow
                              key={contract.id}
                              contract={contract}
                              referenceNow={referenceNow}
                              onComplete={() => setCompletingContract(contract)}
                              onCancel={() => updateStatus(contract.id, "cancelled")}
                            />
                          ))}
                        </div>
                      </PanelCard>
                    ))}
                  </div>
                ))}
              </div>
            )}

            {closedContracts.length > 0 && (
              <div className="space-y-4">
                <h3 className="text-sm font-medium uppercase tracking-wider text-muted">
                  Completed & cancelled ({closedContracts.length})
                </h3>
                {closedContracts.map((contract) => (
                  <PanelCard key={contract.id}>
                    <ContractRow contract={contract} referenceNow={referenceNow} />
                  </PanelCard>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {completingContract && (
        <CompleteReturnModal
          contract={completingContract}
          currentMileage={
            carMileageById.get(completingContract.carId) ??
            completingContract.kmAtPickup ??
            0
          }
          onClose={() => setCompletingContract(null)}
          onConfirm={(kmAtReturn) => completeContract(completingContract.id, kmAtReturn)}
        />
      )}
    </div>
  );
}

function CompleteReturnModal({
  contract,
  currentMileage,
  onClose,
  onConfirm,
}: {
  contract: Contract;
  currentMileage: number;
  onClose: () => void;
  onConfirm: (kmAtReturn: number) => Promise<void>;
}) {
  const baselineKm = contract.kmAtPickup ?? currentMileage;
  const [odometer, setOdometer] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const reading = Number(odometer);
  const isValid =
    odometer !== "" && Number.isFinite(reading) && reading >= baselineKm;
  const kmDriven = isValid ? reading - baselineKm : null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!isValid) return;
    setLoading(true);
    setError("");
    try {
      await onConfirm(reading);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to complete contract");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <PanelCard className="w-full max-w-md">
        <h3 className="font-[family-name:var(--font-syne)] text-xl font-bold">Car returned</h3>
        <p className="mt-1 text-sm text-muted">
          Enter the odometer reading now. We&apos;ll calculate km driven and update the fleet mileage.
        </p>

        <div className="mt-4 space-y-2 rounded-xl border border-border bg-background/60 p-4 text-sm">
          <p>
            <span className="text-muted">Car:</span> {contract.carName}
          </p>
          <p>
            <span className="text-muted">Customer:</span> {contract.customerName}
          </p>
          <p>
            <span className="text-muted">Mileage at pickup:</span>{" "}
            {baselineKm.toLocaleString()} km
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <Field label="Current odometer (km)">
            <input
              className={inputClass}
              type="number"
              min={baselineKm}
              step="1"
              required
              autoFocus
              value={odometer}
              onChange={(e) => setOdometer(e.target.value)}
              placeholder={`e.g. ${(baselineKm + 500).toLocaleString()}`}
            />
          </Field>

          {odometer !== "" && !isValid && Number.isFinite(reading) && (
            <p className="text-sm text-red-400">
              Reading must be at least {baselineKm.toLocaleString()} km (pickup mileage).
            </p>
          )}

          {isValid && kmDriven !== null && (
            <div className="rounded-xl border border-accent/30 bg-accent/5 px-4 py-3 text-sm">
              <p>
                Driven this rental:{" "}
                <span className="font-semibold text-accent">
                  +{kmDriven.toLocaleString()} km
                </span>
              </p>
              <p className="mt-1 text-muted">
                Fleet mileage will update to {reading.toLocaleString()} km
              </p>
            </div>
          )}

          {error && <p className="text-sm text-red-400">{error}</p>}

          <div className="flex gap-2">
            <button type="submit" disabled={loading || !isValid} className={buttonPrimary}>
              {loading ? "Saving..." : "Complete contract"}
            </button>
            <button type="button" onClick={onClose} disabled={loading} className={buttonGhost}>
              Cancel
            </button>
          </div>
        </form>
      </PanelCard>
    </div>
  );
}

function ContractRow({
  contract,
  referenceNow,
  onComplete,
  onCancel,
}: {
  contract: Contract;
  referenceNow: number;
  onComplete?: () => void;
  onCancel?: () => void;
}) {
  const isOverdue = new Date(contract.returnDate).getTime() < referenceNow;

  return (
    <div className="flex flex-col gap-4 p-4 lg:flex-row lg:items-center lg:justify-between">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-medium">{contract.customerName}</p>
          <span className={`rounded-full px-2.5 py-0.5 text-xs capitalize ${statusBadge[contract.status]}`}>
            {contract.status}
          </span>
          {contract.status === "active" && (
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs ${
                isOverdue ? "bg-red-500/20 text-red-400" : "bg-purple-500/20 text-purple-400"
              }`}
            >
              {formatReturnCountdown(contract.returnDate, referenceNow)}
            </span>
          )}
        </div>
        <p className="mt-2 text-sm">
          {formatRentalDateTime(contract.pickupDate)} → {formatRentalDateTime(contract.returnDate)}
          <span className="ml-3 font-medium text-accent">€{contract.totalPrice}</span>
        </p>
        {contract.kmDriven !== null && (
          <p className="mt-1 text-xs text-muted">
            +{contract.kmDriven.toLocaleString()} km driven
            {contract.kmAtReturn !== null &&
              ` · odometer ${contract.kmAtReturn.toLocaleString()} km`}
          </p>
        )}
        {contract.status === "active" && contract.kmAtPickup !== null && (
          <p className="mt-1 text-xs text-muted">
            Mileage at pickup: {contract.kmAtPickup.toLocaleString()} km
          </p>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        <Link
          href={`/admin/contracts/${contract.id}/print`}
          target="_blank"
          rel="noopener noreferrer"
          className={buttonGhost}
        >
          Print
        </Link>
        {contract.status === "active" && onComplete && onCancel && (
          <>
            <button
              onClick={onComplete}
              className={`${buttonPrimary} !bg-green-600 !text-white hover:!bg-green-500`}
            >
              Car returned
            </button>
            <button onClick={onCancel} className={buttonGhost}>
              Cancel
            </button>
          </>
        )}
      </div>
    </div>
  );
}
