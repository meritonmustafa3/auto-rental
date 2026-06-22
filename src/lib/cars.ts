import {
  calculateRentalDays as calcDays,
  isRentalPeriodValid,
  type RentalPeriodInput,
} from "./datetime";

export function calculateRentalDays(period: RentalPeriodInput): number {
  return calcDays(period);
}

export function calculateTotalPrice(
  pricePerDay: number,
  period: RentalPeriodInput
): number {
  return calculateRentalDays(period) * pricePerDay;
}

export function areDatesValid(period: RentalPeriodInput): boolean {
  return isRentalPeriodValid(period);
}
