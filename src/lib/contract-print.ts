import { calculateRentalDaysFromIso, formatRentalDateTime } from "./datetime";
import { getCarById } from "./cars-db";
import { getContractById } from "./contracts-db";
import { getCustomerById } from "./customers-db";
import type { Car, Contract, Customer } from "./types";

export interface ContractPrintData {
  contract: Contract;
  customer: Customer | null;
  car: Car | null;
  rentalDays: number;
  pricePerDay: number;
  contractRef: string;
  issuedDate: string;
}

export async function getContractPrintData(id: string): Promise<ContractPrintData | null> {
  const contract = await getContractById(id);
  if (!contract) return null;

  const [customer, car] = await Promise.all([
    getCustomerById(contract.customerId),
    getCarById(contract.carId),
  ]);

  const rentalDays = calculateRentalDaysFromIso(contract.pickupDate, contract.returnDate);
  const pricePerDay =
    rentalDays > 0
      ? Math.round((contract.totalPrice / rentalDays) * 100) / 100
      : contract.totalPrice;

  return {
    contract,
    customer: customer ?? null,
    car: car ?? null,
    rentalDays,
    pricePerDay,
    contractRef: contract.id.slice(0, 8).toUpperCase(),
    issuedDate: formatRentalDateTime(contract.createdAt),
  };
}
