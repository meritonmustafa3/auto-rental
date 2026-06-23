import { createContractInTransaction } from "./contracts-db";
import { getLicenseAdminPath } from "./file-upload-urls";
import { prisma } from "./prisma";
import { mapBooking, mapCustomer } from "./prisma-mappers";
import type { Booking, BookingStatus } from "./types";

export async function getAllBookings(): Promise<Booking[]> {
  const records = await prisma.booking.findMany({
    orderBy: { createdAt: "desc" },
  });
  return records.map(mapBooking);
}

export async function getBookingById(id: string): Promise<Booking | undefined> {
  const record = await prisma.booking.findUnique({ where: { id } });
  return record ? mapBooking(record) : undefined;
}

export async function createBooking(
  booking: Omit<Booking, "id" | "createdAt" | "updatedAt" | "status">
): Promise<Booking> {
  const now = new Date();
  const record = await prisma.booking.create({
    data: {
      carId: booking.carId,
      carName: booking.carName,
      customerName: booking.customerName,
      customerEmail: booking.customerEmail.toLowerCase(),
      customerPhone: booking.customerPhone,
      pickupDate: booking.pickupDate,
      returnDate: booking.returnDate,
      totalPrice: booking.totalPrice,
      status: "pending",
      driverLicenseUrl: booking.driverLicenseUrl,
      createdAt: now,
      updatedAt: now,
    },
  });
  return mapBooking(record);
}

export async function updateBookingStatus(
  id: string,
  status: BookingStatus
): Promise<Booking | null> {
  try {
    const record = await prisma.booking.update({
      where: { id },
      data: { status, updatedAt: new Date() },
    });
    return mapBooking(record);
  } catch {
    return null;
  }
}

export async function acceptBooking(id: string): Promise<Booking> {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.booking.findUnique({ where: { id } });
    if (!existing) throw new Error("Booking not found");
    if (existing.status !== "pending") {
      throw new Error("Booking has already been processed");
    }

    const booking = mapBooking(existing);

    const customerRecord = await tx.customer.upsert({
      where: { email: booking.customerEmail.toLowerCase() },
      create: {
        name: booking.customerName,
        email: booking.customerEmail.toLowerCase(),
        phone: booking.customerPhone,
        notes: "",
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      update: {
        name: booking.customerName,
        phone: booking.customerPhone,
        updatedAt: new Date(),
      },
    });
    const customer = mapCustomer(customerRecord);

    const licenseNote = booking.driverLicenseUrl
      ? `Driver license: ${getLicenseAdminPath(booking.driverLicenseUrl)}`
      : null;

    await createContractInTransaction(tx, {
      customerId: customer.id,
      carId: booking.carId,
      pickupDate: booking.pickupDate,
      returnDate: booking.returnDate,
      totalPrice: booking.totalPrice,
      notes: [`Created from website booking ${booking.id}`, licenseNote]
        .filter(Boolean)
        .join(". "),
    });

    const updated = await tx.booking.update({
      where: { id },
      data: { status: "accepted", updatedAt: new Date() },
    });

    return mapBooking(updated);
  });
}

export async function rejectBooking(id: string): Promise<Booking | null> {
  return updateBookingStatus(id, "rejected");
}
