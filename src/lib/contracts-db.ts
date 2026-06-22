import { getUnitAvailability } from "./availability";
import { calculateTotalPrice } from "./cars";
import { getCarById, updateCar } from "./cars-db";
import { getCustomerById } from "./customers-db";
import { rentalPeriodFromIso } from "./datetime";
import type { Contract, ContractStatus } from "./types";
import { nowIso, readJsonFile, writeJsonFile } from "./storage";

const CONTRACTS_FILE = "contracts.json";

function normalizeContract(contract: Contract): Contract {
  return {
    ...contract,
    kmAtPickup: contract.kmAtPickup ?? null,
    kmDriven: contract.kmDriven ?? null,
    kmAtReturn: contract.kmAtReturn ?? null,
  };
}

async function readContracts(): Promise<Contract[]> {
  const raw = await readJsonFile<Contract[]>(CONTRACTS_FILE, []);
  return raw.map(normalizeContract);
}

async function writeContracts(contracts: Contract[]): Promise<void> {
  await writeJsonFile(CONTRACTS_FILE, contracts);
}

export async function getAllContracts(): Promise<Contract[]> {
  const contracts = await readContracts();
  return contracts.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export async function getActiveContracts(): Promise<Contract[]> {
  const contracts = await readContracts();
  return contracts.filter((c) => c.status === "active");
}

export async function getContractById(id: string): Promise<Contract | undefined> {
  const contracts = await readContracts();
  return contracts.find((c) => c.id === id);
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
  const now = nowIso();
  const returnTime = returnD.getTime();
  const status: ContractStatus = returnTime < Date.now() ? "completed" : "active";

  const contract: Contract = {
    id: crypto.randomUUID(),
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
  };

  const contracts = await readContracts();
  contracts.push(contract);
  await writeContracts(contracts);
  return contract;
}

export async function updateContractStatus(
  id: string,
  status: ContractStatus
): Promise<Contract | null> {
  const contracts = await readContracts();
  const index = contracts.findIndex((c) => c.id === id);
  if (index === -1) return null;

  contracts[index] = { ...contracts[index], status, updatedAt: nowIso() };
  await writeContracts(contracts);
  return contracts[index];
}

export async function completeContract(
  id: string,
  kmAtReturn: number
): Promise<Contract> {
  if (!Number.isFinite(kmAtReturn) || kmAtReturn < 0) {
    throw new Error("Odometer reading must be 0 or more");
  }

  const contracts = await readContracts();
  const index = contracts.findIndex((c) => c.id === id);
  if (index === -1) throw new Error("Contract not found");

  const contract = contracts[index];
  if (contract.status !== "active") {
    throw new Error("Only active contracts can be completed");
  }

  const car = await getCarById(contract.carId);
  if (!car) throw new Error("Car not found");

  const kmAtPickup = contract.kmAtPickup ?? car.mileageKm;
  if (kmAtReturn < kmAtPickup) {
    throw new Error(
      `Odometer reading must be at least ${kmAtPickup.toLocaleString()} km (mileage at pickup)`
    );
  }

  const kmDriven = kmAtReturn - kmAtPickup;
  const now = nowIso();

  contracts[index] = {
    ...contract,
    status: "completed",
    kmAtPickup,
    kmDriven,
    kmAtReturn,
    updatedAt: now,
  };

  await updateCar(car.id, { mileageKm: kmAtReturn });
  await writeContracts(contracts);
  return contracts[index];
}

export async function deleteContract(id: string): Promise<boolean> {
  const contracts = await readContracts();
  const next = contracts.filter((c) => c.id !== id);
  if (next.length === contracts.length) return false;
  await writeContracts(next);
  return true;
}
