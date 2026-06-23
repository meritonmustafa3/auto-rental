import type { Car, CarUnitDetails, Contract, Customer, Booking } from "./types";
import type { Car as PrismaCar, Contract as PrismaContract, Customer as PrismaCustomer, Booking as PrismaBooking } from "@prisma/client";

function parseJsonArray<T>(value: unknown, fallback: T[]): T[] {
  if (Array.isArray(value)) return value as T[];
  return fallback;
}

export function mapCar(record: PrismaCar): Car {
  return {
    id: record.id,
    name: record.name,
    brand: record.brand,
    category: record.category as Car["category"],
    pricePerDay: record.pricePerDay,
    image: record.image,
    images: parseJsonArray<string>(record.images, []),
    seats: record.seats,
    transmission: record.transmission as Car["transmission"],
    fuel: record.fuel,
    features: parseJsonArray<string>(record.features, []),
    mileageKm: record.mileageKm,
    lastServiceKm: record.lastServiceKm,
    serviceIntervalKm: record.serviceIntervalKm,
    registrationDate: record.registrationDate,
    registrationExpires: record.registrationExpires,
    unitDetails: parseJsonArray<CarUnitDetails>(record.unitDetails, []),
    quantity: record.quantity,
    maintenanceQuantity: record.maintenanceQuantity,
    status: record.status as Car["status"],
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

export function mapCustomer(record: PrismaCustomer): Customer {
  return {
    id: record.id,
    name: record.name,
    email: record.email,
    phone: record.phone,
    notes: record.notes,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

export function mapContract(record: PrismaContract): Contract {
  return {
    id: record.id,
    customerId: record.customerId,
    customerName: record.customerName,
    carId: record.carId,
    carName: record.carName,
    pickupDate: record.pickupDate,
    returnDate: record.returnDate,
    totalPrice: record.totalPrice,
    status: record.status as Contract["status"],
    notes: record.notes,
    kmAtPickup: record.kmAtPickup,
    kmDriven: record.kmDriven,
    kmAtReturn: record.kmAtReturn,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

export function mapBooking(record: PrismaBooking): Booking {
  return {
    id: record.id,
    carId: record.carId,
    carName: record.carName,
    customerName: record.customerName,
    customerEmail: record.customerEmail,
    customerPhone: record.customerPhone,
    pickupDate: record.pickupDate,
    returnDate: record.returnDate,
    totalPrice: record.totalPrice,
    status: record.status as Booking["status"],
    driverLicenseUrl: record.driverLicenseUrl,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}
