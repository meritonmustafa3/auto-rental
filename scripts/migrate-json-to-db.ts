import { promises as fs } from "fs";
import path from "path";
import { prisma } from "../src/lib/prisma";
import { carToPrismaData } from "../src/lib/seed-cars";
import type { Booking, Car, Contract, Customer } from "../src/lib/types";

const DATA_DIR = path.join(process.cwd(), "data");

async function readJson<T>(filename: string, fallback: T): Promise<T> {
  const filePath = path.join(DATA_DIR, filename);
  try {
    const raw = await fs.readFile(filePath, "utf-8");
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

async function main() {
  const cars = await readJson<Car[]>("cars.json", []);
  const customers = await readJson<Customer[]>("customers.json", []);
  const contracts = await readJson<Contract[]>("contracts.json", []);
  const bookings = await readJson<Booking[]>("bookings.json", []);

  console.log(
    `Importing ${cars.length} cars, ${customers.length} customers, ${contracts.length} contracts, ${bookings.length} bookings…`
  );

  for (const car of cars) {
    await prisma.car.upsert({
      where: { id: car.id },
      create: carToPrismaData(car),
      update: carToPrismaData(car),
    });
  }

  for (const customer of customers) {
    await prisma.customer.upsert({
      where: { id: customer.id },
      create: {
        id: customer.id,
        name: customer.name,
        email: customer.email.toLowerCase(),
        phone: customer.phone,
        notes: customer.notes,
        createdAt: new Date(customer.createdAt),
        updatedAt: new Date(customer.updatedAt),
      },
      update: {
        name: customer.name,
        email: customer.email.toLowerCase(),
        phone: customer.phone,
        notes: customer.notes,
        updatedAt: new Date(customer.updatedAt),
      },
    });
  }

  for (const contract of contracts) {
    await prisma.contract.upsert({
      where: { id: contract.id },
      create: {
        id: contract.id,
        customerId: contract.customerId,
        customerName: contract.customerName,
        carId: contract.carId,
        carName: contract.carName,
        pickupDate: contract.pickupDate,
        returnDate: contract.returnDate,
        totalPrice: contract.totalPrice,
        status: contract.status,
        notes: contract.notes,
        kmAtPickup: contract.kmAtPickup,
        kmDriven: contract.kmDriven,
        kmAtReturn: contract.kmAtReturn,
        createdAt: new Date(contract.createdAt),
        updatedAt: new Date(contract.updatedAt),
      },
      update: {
        customerName: contract.customerName,
        carName: contract.carName,
        pickupDate: contract.pickupDate,
        returnDate: contract.returnDate,
        totalPrice: contract.totalPrice,
        status: contract.status,
        notes: contract.notes,
        kmAtPickup: contract.kmAtPickup,
        kmDriven: contract.kmDriven,
        kmAtReturn: contract.kmAtReturn,
        updatedAt: new Date(contract.updatedAt),
      },
    });
  }

  for (const booking of bookings) {
    await prisma.booking.upsert({
      where: { id: booking.id },
      create: {
        id: booking.id,
        carId: booking.carId,
        carName: booking.carName,
        customerName: booking.customerName,
        customerEmail: booking.customerEmail.toLowerCase(),
        customerPhone: booking.customerPhone,
        pickupDate: booking.pickupDate,
        returnDate: booking.returnDate,
        totalPrice: booking.totalPrice,
        status: booking.status,
        driverLicenseUrl: booking.driverLicenseUrl,
        createdAt: new Date(booking.createdAt),
        updatedAt: new Date(booking.updatedAt),
      },
      update: {
        carName: booking.carName,
        customerName: booking.customerName,
        customerEmail: booking.customerEmail.toLowerCase(),
        customerPhone: booking.customerPhone,
        pickupDate: booking.pickupDate,
        returnDate: booking.returnDate,
        totalPrice: booking.totalPrice,
        status: booking.status,
        driverLicenseUrl: booking.driverLicenseUrl,
        updatedAt: new Date(booking.updatedAt),
      },
    });
  }

  console.log("Migration complete.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
