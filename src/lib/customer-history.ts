import type { Booking, Contract, Customer } from "./types";

export type CustomerHistoryKind = "contract" | "booking";

export interface CustomerHistoryEntry {
  id: string;
  kind: CustomerHistoryKind;
  carId: string;
  carName: string;
  pickupDate: string;
  returnDate: string;
  totalPrice: number;
  status: string;
  createdAt: string;
  notes: string;
  kmDriven: number | null;
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function bookingIdFromContractNotes(notes: string): string | null {
  const match = notes.match(/website booking ([\w-]+)/i);
  return match?.[1] ?? null;
}

function bookingMatchesContract(booking: Booking, contract: Contract): boolean {
  return (
    contract.carId === booking.carId &&
    contract.pickupDate === booking.pickupDate &&
    contract.returnDate === booking.returnDate
  );
}

export function getCustomerHistory(
  customer: Customer,
  contracts: Contract[],
  bookings: Booking[]
): CustomerHistoryEntry[] {
  const email = normalizeEmail(customer.email);

  const customerContracts = contracts.filter((c) => c.customerId === customer.id);
  const linkedBookingIds = new Set<string>();

  for (const contract of customerContracts) {
    const bookingId = bookingIdFromContractNotes(contract.notes);
    if (bookingId) linkedBookingIds.add(bookingId);
  }

  const entries: CustomerHistoryEntry[] = customerContracts.map((contract) => ({
    id: contract.id,
    kind: "contract",
    carId: contract.carId,
    carName: contract.carName,
    pickupDate: contract.pickupDate,
    returnDate: contract.returnDate,
    totalPrice: contract.totalPrice,
    status: contract.status,
    createdAt: contract.createdAt,
    notes: contract.notes,
    kmDriven: contract.kmDriven,
  }));

  for (const booking of bookings) {
    if (normalizeEmail(booking.customerEmail) !== email) continue;
    if (linkedBookingIds.has(booking.id)) continue;

    const hasDuplicateContract = customerContracts.some((contract) =>
      bookingMatchesContract(booking, contract)
    );
    if (hasDuplicateContract) continue;

    entries.push({
      id: booking.id,
      kind: "booking",
      carId: booking.carId,
      carName: booking.carName,
      pickupDate: booking.pickupDate,
      returnDate: booking.returnDate,
      totalPrice: booking.totalPrice,
      status: booking.status,
      createdAt: booking.createdAt,
      notes: "",
      kmDriven: null,
    });
  }

  return entries.sort(
    (a, b) => new Date(b.pickupDate).getTime() - new Date(a.pickupDate).getTime()
  );
}

export function getCustomerHistoryStats(history: CustomerHistoryEntry[]) {
  const contracts = history.filter((entry) => entry.kind === "contract");
  const active = contracts.filter((entry) => entry.status === "active").length;
  const completed = contracts.filter((entry) => entry.status === "completed").length;
  const totalSpent = contracts
    .filter((entry) => entry.status !== "cancelled")
    .reduce((sum, entry) => sum + entry.totalPrice, 0);

  return {
    totalRentals: contracts.length,
    activeRentals: active,
    completedRentals: completed,
    websiteRequests: history.filter((entry) => entry.kind === "booking").length,
    totalSpent,
  };
}
