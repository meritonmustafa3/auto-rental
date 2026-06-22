import type { Customer } from "./types";
import { nowIso, readJsonFile, writeJsonFile } from "./storage";

const CUSTOMERS_FILE = "customers.json";

async function readCustomers(): Promise<Customer[]> {
  return readJsonFile(CUSTOMERS_FILE, []);
}

async function writeCustomers(customers: Customer[]): Promise<void> {
  await writeJsonFile(CUSTOMERS_FILE, customers);
}

export async function getAllCustomers(): Promise<Customer[]> {
  const customers = await readCustomers();
  return customers.sort((a, b) => a.name.localeCompare(b.name));
}

export async function getCustomerById(id: string): Promise<Customer | undefined> {
  const customers = await readCustomers();
  return customers.find((c) => c.id === id);
}

export async function findCustomerByEmail(email: string): Promise<Customer | undefined> {
  const customers = await readCustomers();
  return customers.find((c) => c.email.toLowerCase() === email.toLowerCase());
}

export async function createCustomer(
  input: Omit<Customer, "id" | "createdAt" | "updatedAt">
): Promise<Customer> {
  const customers = await readCustomers();
  const now = nowIso();
  const customer: Customer = {
    ...input,
    id: crypto.randomUUID(),
    createdAt: now,
    updatedAt: now,
  };
  customers.push(customer);
  await writeCustomers(customers);
  return customer;
}

export async function updateCustomer(
  id: string,
  updates: Partial<Omit<Customer, "id" | "createdAt">>
): Promise<Customer | null> {
  const customers = await readCustomers();
  const index = customers.findIndex((c) => c.id === id);
  if (index === -1) return null;

  customers[index] = { ...customers[index], ...updates, updatedAt: nowIso() };
  await writeCustomers(customers);
  return customers[index];
}

export async function deleteCustomer(id: string): Promise<boolean> {
  const customers = await readCustomers();
  const next = customers.filter((c) => c.id !== id);
  if (next.length === customers.length) return false;
  await writeCustomers(next);
  return true;
}

export async function upsertCustomerByEmail(input: {
  name: string;
  email: string;
  phone: string;
}): Promise<Customer> {
  const existing = await findCustomerByEmail(input.email);
  if (existing) {
    return (
      (await updateCustomer(existing.id, {
        name: input.name,
        phone: input.phone,
      })) ?? existing
    );
  }
  return createCustomer({ ...input, notes: "" });
}
