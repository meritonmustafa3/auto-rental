import { prisma } from "../src/lib/prisma";
import { SEED_CARS, carToPrismaData } from "../src/lib/seed-cars";

async function main() {
  const count = await prisma.car.count();
  if (count > 0) {
    console.log(`Database already has ${count} cars — skipping seed.`);
    return;
  }

  for (const car of SEED_CARS) {
    await prisma.car.create({ data: carToPrismaData(car) });
  }

  console.log(`Seeded ${SEED_CARS.length} cars.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
