import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { acceptBooking, getBookingById, rejectBooking } from "@/lib/db";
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

    if (status === "accepted") {
      try {
        const booking = await acceptBooking(id);
        return NextResponse.json(booking);
      } catch (error) {
        const message = error instanceof Error ? error.message : "Could not accept booking";
        const code = message.includes("not found") ? 404 : 409;
        return NextResponse.json({ error: message }, { status: code });
      }
    }

    const booking = await rejectBooking(id);
    if (!booking) {
      return NextResponse.json({ error: "Booking not found" }, { status: 404 });
    }

    return NextResponse.json(booking);
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}
