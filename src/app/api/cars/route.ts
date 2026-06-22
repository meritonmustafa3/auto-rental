import { NextRequest, NextResponse } from "next/server";
import { getCarsWithDisplay } from "@/lib/cars-db";
import { getActiveContracts } from "@/lib/contracts-db";
import type { CustomerCar } from "@/lib/types";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const pickupDate = searchParams.get("pickupDate") ?? undefined;
  const returnDate = searchParams.get("returnDate") ?? undefined;

  const period =
    pickupDate && returnDate ? { pickupDate, returnDate } : undefined;

  const contracts = await getActiveContracts();
  const cars = await getCarsWithDisplay(contracts, period);

  const available: CustomerCar[] = cars
    .filter((car) => car.availableUnits > 0)
    .map(({ availableUnits, ...car }) => ({
      ...car,
      availableUnits,
    }));

  return NextResponse.json(available);
}
