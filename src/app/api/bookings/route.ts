import { NextRequest, NextResponse } from "next/server";
import { getUnitAvailability } from "@/lib/availability";
import { calculateTotalPrice } from "@/lib/cars";
import { getCarById } from "@/lib/cars-db";
import { getActiveContracts } from "@/lib/contracts-db";
import { createBooking, getAllBookings } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/auth";
import { rentalPeriodFromIso } from "@/lib/datetime";
import { saveDriverLicenseFile } from "@/lib/file-uploads";

export async function GET() {
  const isAdmin = await isAdminAuthenticated();
  if (!isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const bookings = await getAllBookings();
  return NextResponse.json(bookings);
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const carId = String(formData.get("carId") ?? "");
    const customerName = String(formData.get("customerName") ?? "").trim();
    const customerEmail = String(formData.get("customerEmail") ?? "").trim();
    const customerPhone = String(formData.get("customerPhone") ?? "").trim();
    const pickupDate = String(formData.get("pickupDate") ?? "");
    const returnDate = String(formData.get("returnDate") ?? "");
    const licenseFile = formData.get("driverLicense");

    if (!carId || !customerName || !customerEmail || !customerPhone || !pickupDate || !returnDate) {
      return NextResponse.json({ error: "All fields are required" }, { status: 400 });
    }

    if (!(licenseFile instanceof File) || licenseFile.size === 0) {
      return NextResponse.json({ error: "Driver license photo is required" }, { status: 400 });
    }

    const car = await getCarById(carId);
    if (!car) {
      return NextResponse.json({ error: "Car not found" }, { status: 404 });
    }

    const activeContracts = await getActiveContracts();
    const availability = getUnitAvailability(car, activeContracts, {
      pickupDate,
      returnDate,
    });
    if (availability.available <= 0) {
      return NextResponse.json(
        { error: "No units available for these dates. Please choose different dates." },
        { status: 409 }
      );
    }

    const pickup = new Date(pickupDate);
    const returnD = new Date(returnDate);
    if (returnD <= pickup) {
      return NextResponse.json(
        { error: "Return must be after pickup (date and time)" },
        { status: 400 }
      );
    }

    const driverLicenseUrl = await saveDriverLicenseFile(licenseFile);
    const rentalPeriod = rentalPeriodFromIso(pickupDate, returnDate);
    const totalPrice = calculateTotalPrice(car.pricePerDay, rentalPeriod);

    const booking = await createBooking({
      carId,
      carName: `${car.brand} ${car.name}`,
      customerName,
      customerEmail,
      customerPhone,
      pickupDate,
      returnDate,
      totalPrice,
      driverLicenseUrl,
    });

    return NextResponse.json(booking, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Invalid request";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
