import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { createContract, getAllContracts } from "@/lib/contracts-db";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json(await getAllContracts());
}

export async function POST(request: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    if (!body.customerId || !body.carId || !body.pickupDate || !body.returnDate) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    let totalPrice: number | undefined;
    if (body.totalPrice !== undefined && body.totalPrice !== null && body.totalPrice !== "") {
      totalPrice = Number(body.totalPrice);
      if (!Number.isFinite(totalPrice) || totalPrice < 0) {
        return NextResponse.json({ error: "Invalid total price" }, { status: 400 });
      }
    }

    let pricePerDay: number | undefined;
    if (body.pricePerDay !== undefined && body.pricePerDay !== null && body.pricePerDay !== "") {
      pricePerDay = Number(body.pricePerDay);
      if (!Number.isFinite(pricePerDay) || pricePerDay < 0) {
        return NextResponse.json({ error: "Invalid daily price" }, { status: 400 });
      }
    }

    const contract = await createContract({
      customerId: body.customerId,
      carId: body.carId,
      pickupDate: body.pickupDate,
      returnDate: body.returnDate,
      notes: body.notes,
      totalPrice,
      pricePerDay,
    });

    return NextResponse.json(contract, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Invalid request";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
