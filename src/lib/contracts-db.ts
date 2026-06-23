import { getUnitAvailability } from "./availability";
import { calculateTotalPrice } from "./cars";
import { getCarById } from "./cars-db";
import { getCustomerById } from "./customers-db";
import { rentalPeriodFromIso } from "./datetime";
import { prisma } from "./prisma";
import { mapCar, mapContract } from "./prisma-mappers";
import type { Contract, ContractStatus } from "./types";

export async function getAllContracts(): Promise<Contract[]> {
  const records = await prisma.contract.findMany({
    orderBy: { createdAt: "desc" },
  });
  return records.map(mapContract);
}

export async function getActiveContracts(): Promise<Contract[]> {
  const records = await prisma.contract.findMany({
    where: { status: "active" },
  });
  return records.map(mapContract);
}

export async function getContractById(id: string): Promise<Contract | undefined> {
  const record = await prisma.contract.findUnique({ where: { id } });
  return record ? mapContract(record) : undefined;
}

export async function createContract(input: {
  customerId: string;
  carId: string;
  pickupDate: string;
  returnDate: string;
  notes?: string;
  totalPrice?: number;
  pricePerDay?: number;
}): Promise<Contract> {
  const customer = await getCustomerById(input.customerId);
  const car = await getCarById(input.carId);
  if (!customer) throw new Error("Customer not found");
  if (!car) throw new Error("Car not found");

  const pickup = new Date(input.pickupDate);
  const returnD = new Date(input.returnDate);
  if (returnD <= pickup) throw new Error("Return must be after pickup");

  const activeContracts = await getActiveContracts();
  const availability = getUnitAvailability(car, activeContracts, {
    pickupDate: input.pickupDate,
    returnDate: input.returnDate,
  });
  if (availability.available <= 0) {
    throw new Error("No units available for this model on the selected dates");
  }

  const period = rentalPeriodFromIso(input.pickupDate, input.returnDate);
  let totalPrice: number;
  if (input.pricePerDay !== undefined) {
    if (!Number.isFinite(input.pricePerDay) || input.pricePerDay < 0) {
      throw new Error("Daily price must be 0 or more");
    }
    totalPrice = calculateTotalPrice(input.pricePerDay, period);
  } else if (input.totalPrice !== undefined) {
    totalPrice = input.totalPrice;
  } else {
    totalPrice = calculateTotalPrice(car.pricePerDay, period);
  }
  if (!Number.isFinite(totalPrice) || totalPrice < 0) {
    throw new Error("Total price must be 0 or more");
  }

  const returnTime = returnD.getTime();
  const status: ContractStatus = returnTime < Date.now() ? "completed" : "active";
  const now = new Date();

  const record = await prisma.contract.create({
    data: {
      customerId: customer.id,
      customerName: customer.name,
      carId: car.id,
      carName: `${car.brand} ${car.name}`,
      pickupDate: input.pickupDate,
      returnDate: input.returnDate,
      totalPrice,
      status,
      notes: input.notes ?? "",
      kmAtPickup: car.mileageKm,
      kmDriven: null,
      kmAtReturn: null,
      createdAt: now,
      updatedAt: now,
    },
  });

  return mapContract(record);
}

export async function createContractInTransaction(
  tx: Parameters<Parameters<typeof prisma.$transaction>[0]>[0],
  input: {
    customerId: string;
    carId: string;
    pickupDate: string;
    returnDate: string;
    notes?: string;
    totalPrice?: number;
    pricePerDay?: number;
  }
): Promise<Contract> {
  const customer = await tx.customer.findUnique({ where: { id: input.customerId } });
  const carRecord = await tx.car.findUnique({ where: { id: input.carId } });
  if (!customer) throw new Error("Customer not found");
  if (!carRecord) throw new Error("Car not found");

  const car = mapCar(carRecord);
  const pickup = new Date(input.pickupDate);
  const returnD = new Date(input.returnDate);
  if (returnD <= pickup) throw new Error("Return must be after pickup");

  const activeRecords = await tx.contract.findMany({ where: { status: "active" } });
  const activeContracts = activeRecords.map(mapContract);
  const availability = getUnitAvailability(car, activeContracts, {
    pickupDate: input.pickupDate,
    returnDate: input.returnDate,
  });
  if (availability.available <= 0) {
    throw new Error("No units available for this model on the selected dates");
  }

  const period = rentalPeriodFromIso(input.pickupDate, input.returnDate);
  let totalPrice: number;
  if (input.pricePerDay !== undefined) {
    if (!Number.isFinite(input.pricePerDay) || input.pricePerDay < 0) {
      throw new Error("Daily price must be 0 or more");
    }
    totalPrice = calculateTotalPrice(input.pricePerDay, period);
  } else if (input.totalPrice !== undefined) {
    totalPrice = input.totalPrice;
  } else {
    totalPrice = calculateTotalPrice(car.pricePerDay, period);
  }
  if (!Number.isFinite(totalPrice) || totalPrice < 0) {
    throw new Error("Total price must be 0 or more");
  }

  const returnTime = returnD.getTime();
  const status: ContractStatus = returnTime < Date.now() ? "completed" : "active";
  const now = new Date();

  const record = await tx.contract.create({
    data: {
      customerId: customer.id,
      customerName: customer.name,
      carId: car.id,
      carName: `${car.brand} ${car.name}`,
      pickupDate: input.pickupDate,
      returnDate: input.returnDate,
      totalPrice,
      status,
      notes: input.notes ?? "",
      kmAtPickup: car.mileageKm,
      kmDriven: null,
      kmAtReturn: null,
      createdAt: now,
      updatedAt: now,
    },
  });

  return mapContract(record);
}

export async function updateContractStatus(
  id: string,
  status: ContractStatus
): Promise<Contract | null> {
  try {
    const record = await prisma.contract.update({
      where: { id },
      data: { status, updatedAt: new Date() },
    });
    return mapContract(record);
  } catch {
    return null;
  }
}

export async function completeContract(
  id: string,
  kmAtReturn: number
): Promise<Contract> {
  if (!Number.isFinite(kmAtReturn) || kmAtReturn < 0) {
    throw new Error("Odometer reading must be 0 or more");
  }

  return prisma.$transaction(async (tx) => {
    const record = await tx.contract.findUnique({ where: { id } });
    if (!record) throw new Error("Contract not found");

    const contract = mapContract(record);
    if (contract.status !== "active") {
      throw new Error("Only active contracts can be completed");
    }

    const carRecord = await tx.car.findUnique({ where: { id: contract.carId } });
    if (!carRecord) throw new Error("Car not found");

    const car = mapCar(carRecord);
    const kmAtPickup = contract.kmAtPickup ?? car.mileageKm;
    if (kmAtReturn < kmAtPickup) {
      throw new Error(
        `Odometer reading must be at least ${kmAtPickup.toLocaleString()} km (mileage at pickup)`
      );
    }

    const kmDriven = kmAtReturn - kmAtPickup;
    const now = new Date();

    await tx.car.update({
      where: { id: car.id },
      data: { mileageKm: kmAtReturn, updatedAt: now },
    });

    const updated = await tx.contract.update({
      where: { id },
      data: {
        status: "completed",
        kmAtPickup,
        kmDriven,
        kmAtReturn,
        updatedAt: now,
      },
    });

    return mapContract(updated);
  });
}

export async function deleteContract(id: string): Promise<boolean> {
  try {
    await prisma.contract.delete({ where: { id } });
    return true;
  } catch {
    return false;
  }
}
