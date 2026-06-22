import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { createCar, getAllCars } from "@/lib/cars-db";
import { normalizeCarImages } from "@/lib/car-images";
import { resizeUnitDetails } from "@/lib/car-units";
import { isValidDateYmd } from "@/lib/registration";
import type { CreateCarInput } from "@/lib/types";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const cars = await getAllCars();
  return NextResponse.json(cars);
}

export async function POST(request: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as CreateCarInput;
    if (!body.name || !body.brand || !body.category || !body.pricePerDay) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const quantity = Math.max(1, Number(body.quantity) || 1);
    let maintenanceQuantity = Math.min(
      quantity,
      Math.max(0, Number(body.maintenanceQuantity) || 0)
    );
    if (body.status === "maintenance") {
      maintenanceQuantity = quantity;
    }

    const registrationDate =
      body.registrationDate && isValidDateYmd(body.registrationDate)
        ? body.registrationDate
        : null;
    const registrationExpires =
      body.registrationExpires && isValidDateYmd(body.registrationExpires)
        ? body.registrationExpires
        : null;

    const imageUrls =
      body.images && body.images.length > 0
        ? body.images
        : body.image
          ? [body.image]
          : ["https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?w=800&q=80"];

    const { image, images } = normalizeCarImages({
      id: "new",
      image: imageUrls[0],
      images: imageUrls,
    });

    const car = await createCar({
      name: body.name,
      brand: body.brand,
      category: body.category,
      pricePerDay: Number(body.pricePerDay),
      image,
      images,
      seats: Number(body.seats) || 5,
      transmission: body.transmission || "Automatic",
      fuel: body.fuel || "Petrol",
      features: body.features || [],
      mileageKm: Number(body.mileageKm) || 0,
      quantity,
      maintenanceQuantity,
      registrationDate,
      registrationExpires,
      unitDetails: resizeUnitDetails(body.unitDetails, quantity),
      status: maintenanceQuantity >= quantity ? "maintenance" : "available",
    });

    return NextResponse.json(car, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}
