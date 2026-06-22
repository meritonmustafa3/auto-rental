import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { deleteCar, getCarById, markCarServiced, renewCarRegistration, updateCar } from "@/lib/cars-db";
import { normalizeCarImages } from "@/lib/car-images";
import { resizeUnitDetails } from "@/lib/car-units";
import { isValidDateYmd } from "@/lib/registration";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  try {
    const body = await request.json();

    if (body.markServiced === true) {
      const car = await markCarServiced(id);
      if (!car) return NextResponse.json({ error: "Car not found" }, { status: 404 });
      return NextResponse.json(car);
    }

    if (body.renewRegistration === true) {
      const years = Number(body.renewYears) || 1;
      if (!Number.isFinite(years) || years < 1 || years > 10) {
        return NextResponse.json(
          { error: "Renewal period must be between 1 and 10 years" },
          { status: 400 }
        );
      }
      const car = await renewCarRegistration(id, years);
      if (!car) return NextResponse.json({ error: "Car not found" }, { status: 404 });
      return NextResponse.json(car);
    }

    if (body.pricePerDay !== undefined) {
      const price = Number(body.pricePerDay);
      if (!Number.isFinite(price) || price < 1) {
        return NextResponse.json({ error: "Price must be at least €1" }, { status: 400 });
      }
      body.pricePerDay = price;
    }

    if (body.mileageKm !== undefined) {
      const km = Number(body.mileageKm);
      if (!Number.isFinite(km) || km < 0) {
        return NextResponse.json({ error: "Mileage must be 0 or more" }, { status: 400 });
      }
      body.mileageKm = km;
    }

    if (body.quantity !== undefined) {
      const quantity = Number(body.quantity);
      if (!Number.isFinite(quantity) || quantity < 1) {
        return NextResponse.json({ error: "Quantity must be at least 1" }, { status: 400 });
      }
      body.quantity = quantity;
    }

    if (body.maintenanceQuantity !== undefined) {
      const maintenanceQuantity = Number(body.maintenanceQuantity);
      if (!Number.isFinite(maintenanceQuantity) || maintenanceQuantity < 0) {
        return NextResponse.json({ error: "Maintenance count must be 0 or more" }, { status: 400 });
      }
      body.maintenanceQuantity = maintenanceQuantity;
    }

    if (body.lastServiceKm !== undefined) {
      const lastServiceKm = Number(body.lastServiceKm);
      if (!Number.isFinite(lastServiceKm) || lastServiceKm < 0) {
        return NextResponse.json({ error: "Last service km must be 0 or more" }, { status: 400 });
      }
      body.lastServiceKm = lastServiceKm;
    }

    if (body.serviceIntervalKm !== undefined) {
      const serviceIntervalKm = Number(body.serviceIntervalKm);
      if (!Number.isFinite(serviceIntervalKm) || serviceIntervalKm < 1000) {
        return NextResponse.json(
          { error: "Service interval must be at least 1,000 km" },
          { status: 400 }
        );
      }
      body.serviceIntervalKm = serviceIntervalKm;
    }

    if (body.registrationDate !== undefined) {
      if (body.registrationDate === null || body.registrationDate === "") {
        body.registrationDate = null;
      } else if (!isValidDateYmd(body.registrationDate)) {
        return NextResponse.json({ error: "Invalid registration date" }, { status: 400 });
      }
    }

    if (body.registrationExpires !== undefined) {
      if (body.registrationExpires === null || body.registrationExpires === "") {
        body.registrationExpires = null;
      } else if (!isValidDateYmd(body.registrationExpires)) {
        return NextResponse.json({ error: "Invalid registration expiry date" }, { status: 400 });
      }
    }

    if (body.images !== undefined) {
      if (!Array.isArray(body.images) || body.images.some((url: unknown) => typeof url !== "string")) {
        return NextResponse.json({ error: "Images must be a list of URLs" }, { status: 400 });
      }
      const urls = body.images.map((url: string) => url.trim()).filter(Boolean);
      if (urls.length === 0) {
        return NextResponse.json({ error: "At least one image URL is required" }, { status: 400 });
      }
      const normalized = normalizeCarImages({
        id,
        image: urls[0],
        images: urls,
      });
      body.image = normalized.image;
      body.images = normalized.images;
    }

    if (body.unitDetails !== undefined) {
      if (!Array.isArray(body.unitDetails)) {
        return NextResponse.json({ error: "Unit details must be a list" }, { status: 400 });
      }
      const quantity =
        body.quantity !== undefined ? Number(body.quantity) : (await getCarById(id))?.quantity ?? 1;
      body.unitDetails = resizeUnitDetails(
        body.unitDetails.map((unit: { serialNumber?: string; licensePlate?: string }) => ({
          serialNumber: String(unit.serialNumber ?? "").trim(),
          licensePlate: String(unit.licensePlate ?? "").trim(),
        })),
        quantity
      );
    }

    const car = await updateCar(id, body);
    if (!car) return NextResponse.json({ error: "Car not found" }, { status: 404 });
    return NextResponse.json(car);
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const deleted = await deleteCar(id);
  if (!deleted) return NextResponse.json({ error: "Car not found" }, { status: 404 });
  return NextResponse.json({ success: true });
}

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const car = await getCarById(id);
  if (!car) return NextResponse.json({ error: "Car not found" }, { status: 404 });
  return NextResponse.json(car);
}
