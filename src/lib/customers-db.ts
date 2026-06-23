import type { Customer } from "./types";
import { prisma } from "./prisma";
import { mapCustomer } from "./prisma-mappers";

export async function getAllCustomers(): Promise<Customer[]> {
  const records = await prisma.customer.findMany({ orderBy: { name: "asc" } });
  return records.map(mapCustomer);
}

export async function getCustomerById(id: string): Promise<Customer | undefined> {
  const record = await prisma.customer.findUnique({ where: { id } });
  return record ? mapCustomer(record) : undefined;
}

export async function findCustomerByEmail(email: string): Promise<Customer | undefined> {
  const record = await prisma.customer.findUnique({
    where: { email: email.toLowerCase() },
  });
  return record ? mapCustomer(record) : undefined;
}

export async function createCustomer(
  input: Omit<Customer, "id" | "createdAt" | "updatedAt">
): Promise<Customer> {
  const now = new Date();
  const record = await prisma.customer.create({
    data: {
      name: input.name,
      email: input.email.toLowerCase(),
      phone: input.phone,
      notes: input.notes,
      createdAt: now,
      updatedAt: now,
    },
  });
  return mapCustomer(record);
}

export async function updateCustomer(
  id: string,
  updates: Partial<Omit<Customer, "id" | "createdAt">>
): Promise<Customer | null> {
  try {
    const record = await prisma.customer.update({
      where: { id },
      data: {
        ...updates,
        email: updates.email?.toLowerCase(),
        updatedAt: new Date(),
      },
    });
    return mapCustomer(record);
  } catch {
    return null;
  }
}

export async function deleteCustomer(id: string): Promise<boolean> {
  try {
    await prisma.customer.delete({ where: { id } });
    return true;
  } catch {
    return false;
  }
}

export async function upsertCustomerByEmail(input: {
  name: string;
  email: string;
  phone: string;
}): Promise<Customer> {
  const email = input.email.toLowerCase();
  const now = new Date();
  const record = await prisma.customer.upsert({
    where: { email },
    create: {
      name: input.name,
      email,
      phone: input.phone,
      notes: "",
      createdAt: now,
      updatedAt: now,
    },
    update: {
      name: input.name,
      phone: input.phone,
      updatedAt: now,
    },
  });
  return mapCustomer(record);
}
