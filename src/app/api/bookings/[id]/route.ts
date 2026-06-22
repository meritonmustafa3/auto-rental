import { NextRequest, NextResponse } from "next/server";
import { getBookingById, updateBookingStatus } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/auth";
import { upsertCustomerByEmail } from "@/lib/customers-db";
import { createContract } from "@/lib/contracts-db";
import type { BookingStatus } from "@/lib/types";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const isAdmin = await isAdminAuthenticated();
  if (!isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  try {
    const body = await request.json();
    const status = body.status as BookingStatus;

    if (!["accepted", "rejected"].includes(status)) {
      return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    }

    const existing = await getBookingById(id);
    if (!existing) {
      return NextResponse.json({ error: "Booking not found" }, { status: 404 });
    }

    const booking = await updateBookingStatus(id, status);
    if (!booking) {
      return NextResponse.json({ error: "Booking not found" }, { status: 404 });
    }

    if (status === "accepted") {
      const customer = await upsertCustomerByEmail({
        name: booking.customerName,
        email: booking.customerEmail,
        phone: booking.customerPhone,
      });

      try {
        await createContract({
          customerId: customer.id,
          carId: booking.carId,
          pickupDate: booking.pickupDate,
          returnDate: booking.returnDate,
          totalPrice: booking.totalPrice,
          notes: [
            `Created from website booking ${booking.id}`,
            booking.driverLicenseUrl
              ? `Driver license: ${booking.driverLicenseUrl}`
              : null,
          ]
            .filter(Boolean)
            .join(". "),
        });
      } catch (error) {
        const message = error instanceof Error ? error.message : "Could not create contract";
        return NextResponse.json({ error: message, booking }, { status: 409 });
      }
    }

    return NextResponse.json(booking);
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}
