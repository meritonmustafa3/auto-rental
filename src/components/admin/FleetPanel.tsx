"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import type { Car, CarCategory, CarDisplayStatus, CarStoredStatus, CarUnitDetails, CarWithDisplay } from "@/lib/types";
import { mergeCarImages, getCarImages, splitCarImagesForForm } from "@/lib/car-images";
import { emptyCarUnit, formatUnitDetailsSummary, resizeUnitDetails, unitDetailsEqual } from "@/lib/car-units";
import { uploadCarImages } from "@/lib/car-upload-client";
import { CarPhotoFields } from "./CarPhotoFields";
import { CarUnitFields } from "./CarUnitFields";
import { DateInput } from "../DateInput";
import {
  Field,
  PanelCard,
  buttonGhost,
  buttonPrimary,
  inputClass,
  statusBadge,
} from "./AdminUi";

const categories: CarCategory[] = ["economy", "suv", "luxury", "sports"];
const fuelTypes = ["Petrol", "Diesel", "Hybrid"] as const;

const statusFilters: { id: "all" | CarDisplayStatus; label: string }[] = [
  { id: "all", label: "All" },
  { id: "available", label: "Available" },
  { id: "rented", label: "On the road" },
  { id: "reserved", label: "Reserved" },
  { id: "maintenance", label: "Maintenance" },
];

const emptyForm = {
  name: "",
  brand: "",
  category: "economy" as CarCategory,
  pricePerDay: "45",
  seats: "5",
  transmission: "Automatic" as "Automatic" | "Manual",
  fuel: "Petrol",
  features: "",
  mileageKm: "0",
  quantity: "1",
  registrationDate: "",
  registrationExpires: "",
  status: "available" as CarStoredStatus,
  unitDetails: [emptyCarUnit()],
};

export function FleetPanel({
  cars,
  onRefresh,
}: {
  cars: CarWithDisplay[];
  onRefresh: () => void;
}) {
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [statusFilter, setStatusFilter] = useState<"all" | CarDisplayStatus>("all");
  const [kmEdits, setKmEdits] = useState<Record<string, string>>({});
  const [intervalEdits, setIntervalEdits] = useState<Record<string, string>>({});
  const [regDateEdits, setRegDateEdits] = useState<Record<string, string>>({});
  const [regExpiresEdits, setRegExpiresEdits] = useState<Record<string, string>>({});
  const [priceEdits, setPriceEdits] = useState<Record<string, string>>({});
  const [fuelEdits, setFuelEdits] = useState<Record<string, string>>({});
  const [unitEdits, setUnitEdits] = useState<Record<string, CarUnitDetails[]>>({});
  const [newMainPhoto, setNewMainPhoto] = useState<File | null>(null);
  const [newExtraPhotos, setNewExtraPhotos] = useState<File[]>([]);
  const [editMainPhoto, setEditMainPhoto] = useState<Record<string, File | null>>({});
  const [editExtraPhotos, setEditExtraPhotos] = useState<Record<string, File[]>>({});
  const [loading, setLoading] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const filtered = useMemo(
    () => (statusFilter === "all" ? cars : cars.filter((c) => c.displayStatus === statusFilter)),
    [cars, statusFilter]
  );

  async function handleAddCar(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    if (!newMainPhoto) {
      setError("Attach a main photo");
      setLoading(false);
      return;
    }

    try {
      const uploaded = await uploadCarImages([newMainPhoto, ...newExtraPhotos]);
      const images = mergeCarImages(uploaded[0], uploaded.slice(1));

      const res = await fetch("/api/admin/cars", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          pricePerDay: Number(form.pricePerDay),
          seats: Number(form.seats),
          mileageKm: Number(form.mileageKm),
          quantity: Number(form.quantity) || 1,
          registrationDate: form.registrationDate || null,
          registrationExpires: form.registrationExpires || null,
          unitDetails: resizeUnitDetails(form.unitDetails, Number(form.quantity) || 1),
          features: form.features.split(",").map((f) => f.trim()).filter(Boolean),
          image: images[0],
          images,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to add car");
      setForm(emptyForm);
      setNewMainPhoto(null);
      setNewExtraPhotos([]);
      setShowForm(false);
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add car");
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Remove this car from your fleet?")) return;
    await fetch(`/api/admin/cars/${id}`, { method: "DELETE" });
    onRefresh();
  }

  async function updateCar(id: string, updates: Partial<Car>) {
    const res = await fetch(`/api/admin/cars/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Update failed");
    onRefresh();
  }

  async function saveCarDetails(car: CarWithDisplay) {
    const pricePerDay = Number(priceEdits[car.id] ?? car.pricePerDay);
    const mileageKm = Number(kmEdits[car.id] ?? car.mileageKm);
    const serviceIntervalKm = Number(intervalEdits[car.id] ?? car.serviceIntervalKm);
    const registrationDate = regDateEdits[car.id] ?? car.registrationDate ?? "";
    const registrationExpires = regExpiresEdits[car.id] ?? car.registrationExpires ?? "";
    const fuel = fuelEdits[car.id] ?? car.fuel;
    const unitDetails = unitEdits[car.id] ?? car.unitDetails;
    const mainPhotoFile = editMainPhoto[car.id];
    const extraPhotoFiles = editExtraPhotos[car.id] ?? [];

    let images = getCarImages(car);

    if (!Number.isFinite(pricePerDay) || pricePerDay < 1) {
      setError("Price must be at least €1");
      return;
    }
    if (!Number.isFinite(serviceIntervalKm) || serviceIntervalKm < 1000) {
      setError("Service interval must be at least 1,000 km");
      return;
    }
    if (images.length === 0) {
      setError("Attach a main photo");
      return;
    }

    setSavingId(car.id);
    setError("");
    try {
      if (mainPhotoFile || extraPhotoFiles.length > 0) {
        const uploadedExtras = extraPhotoFiles.length > 0 ? await uploadCarImages(extraPhotoFiles) : [];
        const mainImage = mainPhotoFile
          ? (await uploadCarImages([mainPhotoFile]))[0]
          : getCarImages(car)[0];
        images = mergeCarImages(
          mainImage,
          [...getCarImages(car).slice(1), ...uploadedExtras]
        );
      }

      await updateCar(car.id, {
        pricePerDay,
        mileageKm,
        serviceIntervalKm,
        fuel,
        unitDetails: resizeUnitDetails(unitDetails, car.quantity),
        registrationDate: registrationDate || null,
        registrationExpires: registrationExpires || null,
        images,
      });
      setPriceEdits((prev) => {
        const next = { ...prev };
        delete next[car.id];
        return next;
      });
      setFuelEdits((prev) => {
        const next = { ...prev };
        delete next[car.id];
        return next;
      });
      setUnitEdits((prev) => {
        const next = { ...prev };
        delete next[car.id];
        return next;
      });
      setKmEdits((prev) => {
        const next = { ...prev };
        delete next[car.id];
        return next;
      });
      setIntervalEdits((prev) => {
        const next = { ...prev };
        delete next[car.id];
        return next;
      });
      setRegDateEdits((prev) => {
        const next = { ...prev };
        delete next[car.id];
        return next;
      });
      setRegExpiresEdits((prev) => {
        const next = { ...prev };
        delete next[car.id];
        return next;
      });
      setEditMainPhoto((prev) => {
        const next = { ...prev };
        delete next[car.id];
        return next;
      });
      setEditExtraPhotos((prev) => {
        const next = { ...prev };
        delete next[car.id];
        return next;
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setSavingId(null);
    }
  }

  const hasDetailChanges = (car: CarWithDisplay) => {
    const price = priceEdits[car.id];
    const km = kmEdits[car.id];
    const interval = intervalEdits[car.id];
    const regDate = regDateEdits[car.id];
    const regExpires = regExpiresEdits[car.id];
    const fuel = fuelEdits[car.id];
    const unitDetails = unitEdits[car.id];
    const mainPhotoFile = editMainPhoto[car.id];
    const extraPhotoFiles = editExtraPhotos[car.id] ?? [];
    const photosChanged = Boolean(mainPhotoFile) || extraPhotoFiles.length > 0;
    return (
      (price !== undefined && Number(price) !== car.pricePerDay) ||
      (km !== undefined && Number(km) !== car.mileageKm) ||
      (interval !== undefined && Number(interval) !== car.serviceIntervalKm) ||
      (regDate !== undefined && regDate !== (car.registrationDate ?? "")) ||
      (regExpires !== undefined && regExpires !== (car.registrationExpires ?? "")) ||
      (fuel !== undefined && fuel !== car.fuel) ||
      (unitDetails !== undefined && !unitDetailsEqual(unitDetails, car.unitDetails)) ||
      photosChanged
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-[family-name:var(--font-syne)] text-2xl font-bold">Fleet</h2>
          <p className="mt-1 text-sm text-muted">
            Manage car models, stock quantities, prices, and mileage.
          </p>
        </div>
        <button onClick={() => setShowForm((v) => !v)} className={buttonPrimary}>
          {showForm ? "Cancel" : "+ Add car"}
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {statusFilters.map((f) => (
          <button
            key={f.id}
            onClick={() => setStatusFilter(f.id)}
            className={`rounded-full px-4 py-1.5 text-sm transition ${
              statusFilter === f.id
                ? "bg-accent text-white"
                : "border border-border text-muted hover:text-foreground"
            }`}
          >
            {f.label}
            {f.id !== "all" && (
              <span className="ml-1 opacity-70">
                ({f.id === "maintenance"
                  ? cars.reduce((s, c) => s + c.maintenanceUnits, 0)
                  : cars.filter((c) => c.displayStatus === f.id).length})
              </span>
            )}
          </button>
        ))}
      </div>

      {error && <p className="text-sm text-red-400">{error}</p>}

      {showForm && (
        <PanelCard>
          <form onSubmit={handleAddCar} className="grid gap-4 md:grid-cols-2">
            <Field label="Brand">
              <input className={inputClass} required value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} />
            </Field>
            <Field label="Model name">
              <input className={inputClass} required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </Field>
            <Field label="Category">
              <select className={inputClass} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as CarCategory })}>
                {categories.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </Field>
            <Field label="Fuel">
              <select className={inputClass} value={form.fuel} onChange={(e) => setForm({ ...form, fuel: e.target.value })}>
                {fuelTypes.map((f) => <option key={f} value={f}>{f}</option>)}
              </select>
            </Field>
            <Field label="Transmission">
              <select
                className={inputClass}
                value={form.transmission}
                onChange={(e) =>
                  setForm({ ...form, transmission: e.target.value as "Automatic" | "Manual" })
                }
              >
                <option value="Automatic">Automatic</option>
                <option value="Manual">Manual</option>
              </select>
            </Field>
            <Field label="Price per day (€)">
              <input className={inputClass} type="number" min="1" step="1" required value={form.pricePerDay} onChange={(e) => setForm({ ...form, pricePerDay: e.target.value })} />
            </Field>
            <Field label="Fleet quantity">
              <input
                className={inputClass}
                type="number"
                min="1"
                required
                value={form.quantity}
                onChange={(e) => {
                  const quantity = Number(e.target.value) || 1;
                  setForm({
                    ...form,
                    quantity: e.target.value,
                    unitDetails: resizeUnitDetails(form.unitDetails, quantity),
                  });
                }}
              />
            </Field>
            <Field label="Mileage (km)">
              <input className={inputClass} type="number" min="0" value={form.mileageKm} onChange={(e) => setForm({ ...form, mileageKm: e.target.value })} />
            </Field>
            <Field label="Status">
              <select className={inputClass} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as CarStoredStatus })}>
                <option value="available">Available</option>
                <option value="maintenance">All in maintenance</option>
              </select>
            </Field>
            <DateInput
              id="new-car-registration-date"
              label="Registration date"
              value={form.registrationDate}
              onChange={(registrationDate) => setForm({ ...form, registrationDate })}
            />
            <DateInput
              id="new-car-registration-expires"
              label="Registration expires"
              min={form.registrationDate || undefined}
              value={form.registrationExpires}
              onChange={(registrationExpires) => setForm({ ...form, registrationExpires })}
            />
            <CarUnitFields
              idPrefix="new-car"
              quantity={Number(form.quantity) || 1}
              units={form.unitDetails}
              onChange={(unitDetails) => setForm({ ...form, unitDetails })}
            />
            <CarPhotoFields
              idPrefix="new-car"
              mainRequired
              mainFile={newMainPhoto}
              extraFiles={newExtraPhotos}
              onMainFileChange={setNewMainPhoto}
              onExtraFilesChange={setNewExtraPhotos}
            />
            <Field label="Features (comma separated)">
              <input className={inputClass} value={form.features} onChange={(e) => setForm({ ...form, features: e.target.value })} />
            </Field>
            <div className="md:col-span-2">
              <button type="submit" disabled={loading} className={buttonPrimary}>
                {loading ? "Uploading & saving..." : "Save car"}
              </button>
            </div>
          </form>
        </PanelCard>
      )}

      <div className="grid gap-5 md:grid-cols-2">
        {filtered.map((car) => (
          <PanelCard key={car.id} className="overflow-hidden !p-0">
            <div className="relative h-40 w-full">
              <Image src={car.image} alt={`${car.brand} ${car.name}`} fill className="object-cover" sizes="400px" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
              <span className={`absolute left-3 top-3 rounded-full px-2.5 py-0.5 text-xs capitalize ${statusBadge[car.displayStatus]}`}>
                {car.displayStatus === "rented" ? "On the road" : car.displayStatus}
              </span>
              <span className="absolute right-3 top-3 rounded-full bg-black/70 px-2.5 py-0.5 text-xs backdrop-blur-sm">
                {car.totalUnits} units · {car.availableUnits} free
              </span>
              <div className="absolute bottom-3 left-3 right-3">
                <p className="text-[10px] uppercase tracking-wider text-accent">{car.brand}</p>
                <h3 className="font-[family-name:var(--font-syne)] text-lg font-bold">{car.name}</h3>
              </div>
            </div>

            <div className="space-y-4 p-4">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted">
                  {car.category} · {car.fuel} · {car.transmission} · {car.mileageKm.toLocaleString()} km
                </span>
                <span className="font-[family-name:var(--font-syne)] text-xl font-bold text-accent">
                  €{priceEdits[car.id] ?? car.pricePerDay}
                  <span className="text-xs font-normal text-muted">/day</span>
                </span>
              </div>
              {formatUnitDetailsSummary(car.unitDetails) && (
                <p className="text-xs text-muted">
                  {formatUnitDetailsSummary(car.unitDetails)}
                </p>
              )}

              <div className="grid grid-cols-2 gap-3">
                <Field label="Price (€/day)">
                  <input
                    className={inputClass}
                    type="number"
                    min="1"
                    value={priceEdits[car.id] ?? String(car.pricePerDay)}
                    onChange={(e) => setPriceEdits({ ...priceEdits, [car.id]: e.target.value })}
                  />
                </Field>
                <Field label="Fuel">
                  <select
                    className={inputClass}
                    value={fuelEdits[car.id] ?? car.fuel}
                    onChange={(e) => setFuelEdits({ ...fuelEdits, [car.id]: e.target.value })}
                  >
                    {[...new Set([car.fuel, ...fuelTypes])].map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Km">
                  <input
                    className={inputClass}
                    type="number"
                    min="0"
                    value={kmEdits[car.id] ?? String(car.mileageKm)}
                    onChange={(e) => setKmEdits({ ...kmEdits, [car.id]: e.target.value })}
                  />
                </Field>
                <Field label="Service every (km)">
                  <input
                    className={inputClass}
                    type="number"
                    min="1000"
                    step="1000"
                    value={intervalEdits[car.id] ?? String(car.serviceIntervalKm)}
                    onChange={(e) => setIntervalEdits({ ...intervalEdits, [car.id]: e.target.value })}
                  />
                </Field>
                <DateInput
                  id={`reg-date-${car.id}`}
                  label="Registration date"
                  value={regDateEdits[car.id] ?? car.registrationDate ?? ""}
                  onChange={(date) => setRegDateEdits({ ...regDateEdits, [car.id]: date })}
                />
                <DateInput
                  id={`reg-expires-${car.id}`}
                  label="Registration expires"
                  min={regDateEdits[car.id] ?? car.registrationDate ?? undefined}
                  value={regExpiresEdits[car.id] ?? car.registrationExpires ?? ""}
                  onChange={(date) => setRegExpiresEdits({ ...regExpiresEdits, [car.id]: date })}
                />
                <CarUnitFields
                  idPrefix={`edit-${car.id}`}
                  quantity={car.quantity}
                  units={unitEdits[car.id] ?? car.unitDetails}
                  onChange={(units) => setUnitEdits({ ...unitEdits, [car.id]: units })}
                />
                <CarPhotoFields
                  idPrefix={`edit-${car.id}`}
                  mainFile={editMainPhoto[car.id] ?? null}
                  extraFiles={editExtraPhotos[car.id] ?? []}
                  existingMain={splitCarImagesForForm(getCarImages(car)).mainImage}
                  existingExtras={getCarImages(car).slice(1)}
                  onMainFileChange={(file) =>
                    setEditMainPhoto({ ...editMainPhoto, [car.id]: file })
                  }
                  onExtraFilesChange={(files) =>
                    setEditExtraPhotos({ ...editExtraPhotos, [car.id]: files })
                  }
                />
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => saveCarDetails(car)}
                  disabled={savingId === car.id || !hasDetailChanges(car)}
                  className={buttonPrimary}
                >
                  {savingId === car.id ? "Saving..." : "Save"}
                </button>
                <button onClick={() => handleDelete(car.id)} className={`${buttonGhost} hover:border-red-500/50 hover:text-red-400`}>
                  Remove
                </button>
              </div>
            </div>
          </PanelCard>
        ))}
      </div>
    </div>
  );
}
