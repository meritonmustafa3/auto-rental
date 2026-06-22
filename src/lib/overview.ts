import { getCarsWithDisplay } from "./cars-db";
import { getAllBookings } from "./db";
import { getActiveContracts, getAllContracts } from "./contracts-db";
import { getAllCustomers } from "./customers-db";
import type { Booking, CarWithDisplay, Contract, Customer } from "./types";

export interface OverviewData {
  cars: CarWithDisplay[];
  contracts: Contract[];
  bookings: Booking[];
  customers: Customer[];
  stats: {
    totalUnits: number;
    availableUnits: number;
    rentedUnits: number;
    reservedUnits: number;
    maintenanceUnits: number;
    pendingBookings: number;
    customers: number;
    activeContracts: number;
  };
}

export async function getOverviewData(): Promise<OverviewData> {
  const contracts = await getAllContracts();
  const activeContracts = await getActiveContracts();
  const cars = await getCarsWithDisplay(activeContracts);
  const bookings = await getAllBookings();
  const customers = await getAllCustomers();

  const now = Date.now();
  let totalUnits = 0;
  let availableUnits = 0;
  let rentedUnits = 0;
  let reservedUnits = 0;
  let maintenanceUnits = 0;

  for (const car of cars) {
    totalUnits += car.totalUnits;
    availableUnits += car.availableUnits;
    maintenanceUnits += car.maintenanceUnits;

    const onRoad = activeContracts.filter(
      (c) =>
        c.carId === car.id &&
        new Date(c.pickupDate).getTime() <= now &&
        now <= new Date(c.returnDate).getTime()
    ).length;

    rentedUnits += onRoad;
    reservedUnits += Math.max(0, car.bookedUnits - onRoad);
  }

  return {
    cars,
    contracts,
    bookings,
    customers,
    stats: {
      totalUnits,
      availableUnits,
      rentedUnits,
      reservedUnits,
      maintenanceUnits,
      pendingBookings: bookings.filter((b) => b.status === "pending").length,
      customers: customers.length,
      activeContracts: activeContracts.length,
    },
  };
}
