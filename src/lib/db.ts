import { promises as fs } from "fs";
import path from "path";
import type { Booking, BookingStatus } from "./types";

const DATA_DIR = path.join(process.cwd(), "data");
const BOOKINGS_FILE = path.join(DATA_DIR, "bookings.json");

async function ensureDataFile(): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    await fs.access(BOOKINGS_FILE);
  } catch {
    await fs.writeFile(BOOKINGS_FILE, "[]", "utf-8");
  }
}

async function readBookings(): Promise<Booking[]> {
  await ensureDataFile();
  const raw = await fs.readFile(BOOKINGS_FILE, "utf-8");
  const bookings = JSON.parse(raw) as Booking[];
  return bookings.map((booking) => ({
    ...booking,
    driverLicenseUrl: booking.driverLicenseUrl ?? null,
  }));
}

async function writeBookings(bookings: Booking[]): Promise<void> {
  await ensureDataFile();
  await fs.writeFile(BOOKINGS_FILE, JSON.stringify(bookings, null, 2), "utf-8");
}

export async function getAllBookings(): Promise<Booking[]> {
  const bookings = await readBookings();
  return bookings.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export async function getBookingById(id: string): Promise<Booking | undefined> {
  const bookings = await readBookings();
  return bookings.find((b) => b.id === id);
}

export async function createBooking(
  booking: Omit<Booking, "id" | "createdAt" | "updatedAt" | "status">
): Promise<Booking> {
  const bookings = await readBookings();
  const now = new Date().toISOString();
  const newBooking: Booking = {
    ...booking,
    id: crypto.randomUUID(),
    status: "pending",
    createdAt: now,
    updatedAt: now,
  };
  bookings.push(newBooking);
  await writeBookings(bookings);
  return newBooking;
}

export async function updateBookingStatus(
  id: string,
  status: BookingStatus
): Promise<Booking | null> {
  const bookings = await readBookings();
  const index = bookings.findIndex((b) => b.id === id);
  if (index === -1) return null;

  bookings[index] = {
    ...bookings[index],
    status,
    updatedAt: new Date().toISOString(),
  };
  await writeBookings(bookings);
  return bookings[index];
}
