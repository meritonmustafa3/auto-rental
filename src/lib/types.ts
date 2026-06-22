export type BookingStatus = "pending" | "accepted" | "rejected";
export type CarCategory = "economy" | "suv" | "luxury" | "sports";
export type CarStoredStatus = "available" | "maintenance";
export type CarDisplayStatus = "available" | "rented" | "reserved" | "maintenance";
export type ContractStatus = "active" | "completed" | "cancelled";

export interface CarUnitDetails {
  serialNumber: string;
  licensePlate: string;
}

export interface Car {
  id: string;
  name: string;
  brand: string;
  category: CarCategory;
  pricePerDay: number;
  image: string;
  images: string[];
  seats: number;
  transmission: "Automatic" | "Manual";
  fuel: string;
  features: string[];
  mileageKm: number;
  lastServiceKm: number;
  serviceIntervalKm: number;
  registrationDate: string | null;
  registrationExpires: string | null;
  unitDetails: CarUnitDetails[];
  quantity: number;
  maintenanceQuantity: number;
  status: CarStoredStatus;
  createdAt: string;
  updatedAt: string;
}

export interface CarWithDisplay extends Car {
  displayStatus: CarDisplayStatus;
  totalUnits: number;
  availableUnits: number;
  bookedUnits: number;
  maintenanceUnits: number;
}

export interface CustomerCar extends Car {
  availableUnits: number;
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface Contract {
  id: string;
  customerId: string;
  customerName: string;
  carId: string;
  carName: string;
  pickupDate: string;
  returnDate: string;
  totalPrice: number;
  status: ContractStatus;
  notes: string;
  kmAtPickup: number | null;
  kmDriven: number | null;
  kmAtReturn: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface Booking {
  id: string;
  carId: string;
  carName: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  pickupDate: string;
  returnDate: string;
  totalPrice: number;
  status: BookingStatus;
  driverLicenseUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateBookingInput {
  carId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  pickupDate: string;
  returnDate: string;
}

export interface CreateCarInput {
  name: string;
  brand: string;
  category: CarCategory;
  pricePerDay: number;
  image: string;
  images?: string[];
  seats: number;
  transmission: "Automatic" | "Manual";
  fuel: string;
  features: string[];
  mileageKm: number;
  quantity?: number;
  lastServiceKm?: number;
  serviceIntervalKm?: number;
  registrationDate?: string | null;
  registrationExpires?: string | null;
  unitDetails?: CarUnitDetails[];
  maintenanceQuantity?: number;
  status?: CarStoredStatus;
}

export interface CreateCustomerInput {
  name: string;
  email: string;
  phone: string;
  notes?: string;
}

export interface CreateContractInput {
  customerId: string;
  carId: string;
  pickupDate: string;
  returnDate: string;
  notes?: string;
  totalPrice?: number;
  pricePerDay?: number;
}
