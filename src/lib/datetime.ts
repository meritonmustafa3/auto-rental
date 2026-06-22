export const DEFAULT_PICKUP_TIME = "09:00";
export const DEFAULT_RETURN_TIME = "18:00";

export const RENTAL_TIME_OPTIONS = [
  "07:00",
  "08:00",
  "09:00",
  "10:00",
  "11:00",
  "12:00",
  "13:00",
  "14:00",
  "15:00",
  "16:00",
  "17:00",
  "18:00",
  "19:00",
  "20:00",
] as const;

export function formatTimeLabel(time: string): string {
  const [hours, minutes] = parseTimeParts(time);
  const period = hours >= 12 ? "PM" : "AM";
  const hour12 = hours % 12 || 12;
  return `${hour12}:${String(minutes).padStart(2, "0")} ${period}`;
}

export function getAvailableReturnTimes(pickupTime: string, sameDay: boolean): string[] {
  if (!sameDay) return [...RENTAL_TIME_OPTIONS];
  return RENTAL_TIME_OPTIONS.filter((time) => time > pickupTime);
}

export interface RentalPeriodInput {
  pickupDate: string;
  pickupTime: string;
  returnDate: string;
  returnTime: string;
}

function parseDateParts(date: string): [number, number, number] {
  const [year, month, day] = date.split("-").map(Number);
  return [year, month, day];
}

function parseTimeParts(time: string): [number, number] {
  const [hours, minutes] = time.split(":").map(Number);
  return [hours, minutes];
}

export function combineDateTime(date: string, time: string): Date {
  const [year, month, day] = parseDateParts(date);
  const [hours, minutes] = parseTimeParts(time);
  return new Date(year, month - 1, day, hours, minutes, 0, 0);
}

export function toStorageDatetime(date: string, time: string): string {
  return combineDateTime(date, time).toISOString();
}

export function addDaysToDate(date: string, days: number): string {
  const [year, month, day] = parseDateParts(date);
  const next = new Date(year, month - 1, day + days);
  const y = next.getFullYear();
  const m = String(next.getMonth() + 1).padStart(2, "0");
  const d = String(next.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function calculateRentalDays({
  pickupDate,
  pickupTime,
  returnDate,
  returnTime,
}: RentalPeriodInput): number {
  const pickup = combineDateTime(pickupDate, pickupTime);
  const returnD = combineDateTime(returnDate, returnTime);

  if (returnD <= pickup) return 0;

  const hours = (returnD.getTime() - pickup.getTime()) / (1000 * 60 * 60);
  return Math.max(1, Math.ceil(hours / 24));
}

export function isRentalPeriodValid(period: RentalPeriodInput): boolean {
  const { pickupDate, pickupTime, returnDate, returnTime } = period;
  if (!pickupDate || !pickupTime || !returnDate || !returnTime) return false;
  return combineDateTime(returnDate, returnTime) > combineDateTime(pickupDate, pickupTime);
}

export function formatRentalDateTime(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export function formatRentalDuration(days: number): string {
  return `${days} ${days === 1 ? "day" : "days"}`;
}

export function formatPeriodLabel(period: RentalPeriodInput): string {
  const pickup = combineDateTime(period.pickupDate, period.pickupTime);
  const returnD = combineDateTime(period.returnDate, period.returnTime);
  const dateOpts: Intl.DateTimeFormatOptions = { dateStyle: "medium", timeStyle: "short" };
  return `${pickup.toLocaleString(undefined, dateOpts)} → ${returnD.toLocaleString(undefined, dateOpts)}`;
}

export function getLocalToday(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getLocalDateFromIso(iso: string): string {
  return formatLocalDate(new Date(iso));
}

export function getDayOffsetFromToday(dateYmd: string, todayYmd: string): number {
  const today = combineDateTime(todayYmd, "00:00");
  const target = combineDateTime(dateYmd, "00:00");
  return Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

function formatLocalDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatLocalTime(date: Date): string {
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${hours}:${minutes}`;
}

export function rentalPeriodFromIso(pickupIso: string, returnIso: string): RentalPeriodInput {
  const pickup = new Date(pickupIso);
  const returnD = new Date(returnIso);
  return {
    pickupDate: formatLocalDate(pickup),
    pickupTime: formatLocalTime(pickup),
    returnDate: formatLocalDate(returnD),
    returnTime: formatLocalTime(returnD),
  };
}

export function calculateRentalDaysFromIso(pickupIso: string, returnIso: string): number {
  return calculateRentalDays(rentalPeriodFromIso(pickupIso, returnIso));
}

export function suggestReturnDate(pickupDate: string): string {
  return addDaysToDate(pickupDate, 1);
}

export function formatReturnCountdown(returnIso: string, nowMs: number): string {
  const diffMs = new Date(returnIso).getTime() - nowMs;

  if (diffMs < 0) {
    const overdueDays = Math.ceil(Math.abs(diffMs) / (1000 * 60 * 60 * 24));
    return overdueDays === 1 ? "Overdue 1 day" : `Overdue ${overdueDays} days`;
  }

  const diffHours = diffMs / (1000 * 60 * 60);
  if (diffHours < 1) return "Returns within 1 hour";
  if (diffHours < 24) {
    const hours = Math.ceil(diffHours);
    return hours === 1 ? "Returns in 1 hour" : `Returns in ${hours} hours`;
  }

  const diffDays = Math.ceil(diffHours / 24);
  if (diffDays === 1) return "Returns tomorrow";
  return `Returns in ${diffDays} days`;
}
