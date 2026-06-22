import { addDaysToDate, getDayOffsetFromToday, getLocalDateFromIso, getLocalToday } from "./datetime";
import type { Contract } from "./types";

export interface ContractCarGroup {
  carId: string;
  carName: string;
  image?: string;
  contracts: Contract[];
  nextReturnMs: number;
}

export type ReturnDayBucket = "overdue" | "today" | "tomorrow" | "dayAfter" | "later";

export interface ReturnDaySection {
  id: ReturnDayBucket;
  label: string;
  totalCount: number;
  carGroups: ContractCarGroup[];
}

const SECTION_ORDER: ReturnDayBucket[] = [
  "overdue",
  "today",
  "tomorrow",
  "dayAfter",
  "later",
];

export function sortContractsByReturnDate(contracts: Contract[]): Contract[] {
  return [...contracts].sort(
    (a, b) => new Date(a.returnDate).getTime() - new Date(b.returnDate).getTime()
  );
}

function bucketFromOffset(offset: number): ReturnDayBucket {
  if (offset < 0) return "overdue";
  if (offset === 0) return "today";
  if (offset === 1) return "tomorrow";
  if (offset === 2) return "dayAfter";
  return "later";
}

function sectionLabel(id: ReturnDayBucket, todayYmd: string): string {
  switch (id) {
    case "overdue":
      return "Overdue";
    case "today":
      return "Returning today";
    case "tomorrow":
      return "Returning tomorrow";
    case "dayAfter": {
      const date = addDaysToDate(todayYmd, 2);
      const formatted = new Date(`${date}T12:00:00`).toLocaleDateString(undefined, {
        weekday: "short",
        month: "short",
        day: "numeric",
      });
      return `Returning ${formatted}`;
    }
    case "later":
      return "Returning later";
  }
}

function buildCarGroups(
  contracts: Contract[],
  carImages?: Map<string, string>
): ContractCarGroup[] {
  const byCar = new Map<string, Contract[]>();

  for (const contract of contracts) {
    const list = byCar.get(contract.carId) ?? [];
    list.push(contract);
    byCar.set(contract.carId, list);
  }

  return Array.from(byCar.entries())
    .map(([carId, items]) => {
      const sorted = sortContractsByReturnDate(items);
      return {
        carId,
        carName: sorted[0].carName,
        image: carImages?.get(carId),
        contracts: sorted,
        nextReturnMs: new Date(sorted[0].returnDate).getTime(),
      };
    })
    .sort((a, b) => a.nextReturnMs - b.nextReturnMs);
}

export function groupActiveContractsByReturnDay(
  contracts: Contract[],
  carImages?: Map<string, string>,
  todayYmd: string = getLocalToday()
): ReturnDaySection[] {
  const active = contracts.filter((c) => c.status === "active");
  const bucketContracts = new Map<ReturnDayBucket, Contract[]>();

  for (const bucket of SECTION_ORDER) {
    bucketContracts.set(bucket, []);
  }

  for (const contract of active) {
    const returnDate = getLocalDateFromIso(contract.returnDate);
    const offset = getDayOffsetFromToday(returnDate, todayYmd);
    const bucket = bucketFromOffset(offset);
    bucketContracts.get(bucket)!.push(contract);
  }

  return SECTION_ORDER.map((id) => {
    const items = bucketContracts.get(id)!;
    const carGroups = buildCarGroups(items, carImages);
    return {
      id,
      label: sectionLabel(id, todayYmd),
      totalCount: items.length,
      carGroups,
    };
  }).filter((section) => section.totalCount > 0);
}

export function groupActiveContractsByCar(
  contracts: Contract[],
  carImages?: Map<string, string>
): ContractCarGroup[] {
  const active = contracts.filter((c) => c.status === "active");
  return buildCarGroups(active, carImages);
}
