"use client";

import Link from "next/link";
import { BrandLogo } from "@/components/BrandLogo";
import type { ContractPrintData } from "@/lib/contract-print";
import { RENTAL_COMPANY_NAME } from "@/lib/company";
import { formatRentalDateTime, formatRentalDuration } from "@/lib/datetime";

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 border-b border-neutral-200 py-2 text-sm last:border-b-0">
      <span className="text-neutral-500">{label}</span>
      <span className="text-right font-medium text-neutral-900">{value}</span>
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="mb-3 border-b-2 border-red-600 pb-1 text-xs font-bold uppercase tracking-widest text-neutral-900">
      {children}
    </h2>
  );
}

export function ContractPrintView({ data }: { data: ContractPrintData }) {
  const { contract, customer, car, rentalDays, pricePerDay, contractRef, issuedDate } = data;

  return (
    <div className="min-h-screen bg-neutral-100 text-neutral-900 print:bg-white print:text-black">
      <div className="print:hidden sticky top-0 z-10 flex items-center justify-between border-b border-neutral-200 bg-white px-4 py-3 shadow-sm">
        <Link
          href="/admin/dashboard"
          className="text-sm text-neutral-600 transition hover:text-neutral-900"
        >
          ← Back to dashboard
        </Link>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-neutral-700"
          >
            Print contract
          </button>
        </div>
      </div>

      <article className="contract-print mx-auto max-w-[210mm] overflow-hidden bg-white shadow-lg print:max-w-none print:shadow-none">
        <header className="contract-print-header bg-neutral-950 px-10 py-5 print:px-0">
          <div className="flex items-start justify-between gap-6">
            <BrandLogo variant="print" />
            <div className="text-right text-sm text-white/80">
              <p className="text-lg font-bold uppercase tracking-wide text-white">Rental Agreement</p>
              <p className="mt-2">
                Contract no.{" "}
                <span className="font-mono font-semibold text-white">{contractRef}</span>
              </p>
              <p>Issued: {issuedDate}</p>
              <p className="mt-1 capitalize">
                Status: <span className="font-medium text-white">{contract.status}</span>
              </p>
            </div>
          </div>
        </header>

        <div className="px-10 py-10 print:px-0 print:py-8">
        <div className="mb-8 grid gap-8 md:grid-cols-2">
          <section>
            <SectionTitle>Customer</SectionTitle>
            <div className="space-y-0">
              <DetailRow label="Full name" value={contract.customerName} />
              {customer?.phone && <DetailRow label="Phone" value={customer.phone} />}
              {customer?.email && <DetailRow label="Email" value={customer.email} />}
              {customer?.notes && <DetailRow label="Notes" value={customer.notes} />}
            </div>
          </section>

          <section>
            <SectionTitle>Vehicle</SectionTitle>
            <div className="space-y-0">
              <DetailRow label="Model" value={contract.carName} />
              {car && (
                <>
                  <DetailRow label="Category" value={car.category} />
                  <DetailRow label="Transmission" value={car.transmission} />
                  <DetailRow label="Fuel" value={car.fuel} />
                  <DetailRow label="Seats" value={String(car.seats)} />
                  {car.unitDetails.map((unit, index) => {
                    if (!unit.serialNumber && !unit.licensePlate) return null;
                    const prefix = car.unitDetails.length > 1 ? `Vehicle ${index + 1} · ` : "";
                    return (
                      <div key={`unit-${index}`}>
                        {unit.serialNumber && (
                          <DetailRow
                            label={`${prefix}Serial number`}
                            value={unit.serialNumber}
                          />
                        )}
                        {unit.licensePlate && (
                          <DetailRow
                            label={`${prefix}License plate`}
                            value={unit.licensePlate}
                          />
                        )}
                      </div>
                    );
                  })}
                </>
              )}
            </div>
          </section>
        </div>

        <section className="mb-8">
          <SectionTitle>Rental details</SectionTitle>
          <div className="overflow-hidden rounded-lg border border-neutral-300">
            <table className="w-full text-sm">
              <tbody>
                <tr className="border-b border-neutral-200">
                  <td className="bg-neutral-50 px-4 py-3 font-medium text-neutral-600">Pickup</td>
                  <td className="px-4 py-3 font-medium">{formatRentalDateTime(contract.pickupDate)}</td>
                </tr>
                <tr className="border-b border-neutral-200">
                  <td className="bg-neutral-50 px-4 py-3 font-medium text-neutral-600">Return</td>
                  <td className="px-4 py-3 font-medium">{formatRentalDateTime(contract.returnDate)}</td>
                </tr>
                <tr className="border-b border-neutral-200">
                  <td className="bg-neutral-50 px-4 py-3 font-medium text-neutral-600">Duration</td>
                  <td className="px-4 py-3">{formatRentalDuration(rentalDays)}</td>
                </tr>
                <tr className="border-b border-neutral-200">
                  <td className="bg-neutral-50 px-4 py-3 font-medium text-neutral-600">Daily rate</td>
                  <td className="px-4 py-3">€{pricePerDay}/day</td>
                </tr>
                <tr className="border-b border-neutral-200">
                  <td className="bg-neutral-50 px-4 py-3 font-medium text-neutral-600">Total amount</td>
                  <td className="px-4 py-3 text-lg font-bold">€{contract.totalPrice}</td>
                </tr>
                {contract.kmAtPickup !== null && (
                  <tr className="border-b border-neutral-200">
                    <td className="bg-neutral-50 px-4 py-3 font-medium text-neutral-600">Mileage at pickup</td>
                    <td className="px-4 py-3">{contract.kmAtPickup.toLocaleString()} km</td>
                  </tr>
                )}
                {contract.kmAtReturn !== null && (
                  <tr className="border-b border-neutral-200">
                    <td className="bg-neutral-50 px-4 py-3 font-medium text-neutral-600">Mileage at return</td>
                    <td className="px-4 py-3">{contract.kmAtReturn.toLocaleString()} km</td>
                  </tr>
                )}
                {contract.kmDriven !== null && (
                  <tr>
                    <td className="bg-neutral-50 px-4 py-3 font-medium text-neutral-600">Km driven</td>
                    <td className="px-4 py-3">+{contract.kmDriven.toLocaleString()} km</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        {contract.notes && (
          <section className="mb-8">
            <SectionTitle>Additional notes</SectionTitle>
            <p className="rounded-lg border border-neutral-200 bg-neutral-50 px-4 py-3 text-sm">
              {contract.notes}
            </p>
          </section>
        )}

        <section className="mb-10">
          <SectionTitle>Terms &amp; conditions</SectionTitle>
          <ol className="list-decimal space-y-2 pl-5 text-xs leading-relaxed text-neutral-700">
            <li>
              The renter confirms possession of a valid driving licence and agrees to use the vehicle
              only for lawful purposes within the agreed rental period.
            </li>
            <li>
              The vehicle must be returned on or before the agreed date and time, with the same fuel
              level and in comparable condition, subject to normal wear.
            </li>
            <li>
              The renter is responsible for traffic fines, tolls, and any damage caused during the
              rental period, except where covered by the agreed insurance terms.
            </li>
            <li>
              Late returns may incur additional daily charges. Excess mileage beyond any agreed limit
              may be billed separately.
            </li>
            <li>
              {RENTAL_COMPANY_NAME} reserves the right to terminate the rental and recover the vehicle
              in case of breach of these terms or misuse of the vehicle.
            </li>
          </ol>
        </section>

        <footer className="grid gap-10 border-t border-neutral-300 pt-8 md:grid-cols-2">
          <div>
            <p className="mb-10 text-xs uppercase tracking-wider text-neutral-500">Customer signature</p>
            <div className="border-b border-neutral-400" />
            <p className="mt-2 text-xs text-neutral-500">Date: ___________________</p>
          </div>
          <div>
            <p className="mb-10 text-xs uppercase tracking-wider text-neutral-500">Authorized representative</p>
            <div className="border-b border-neutral-400" />
            <p className="mt-2 text-xs text-neutral-500">Date: ___________________</p>
          </div>
        </footer>

        <p className="mt-8 text-center text-[10px] text-neutral-400 print:mt-6">
          {RENTAL_COMPANY_NAME} · Contract {contractRef} · Generated {issuedDate}
        </p>
        </div>
      </article>
    </div>
  );
}
