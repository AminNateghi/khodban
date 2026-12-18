import dayjs from "dayjs";
import jalaliday from "jalaliday";
import { convertEnglishNumberToPersian } from "./number-format";
import { metersToDisplayDistance } from "./trip-odometer";

export {
  calculateEndOdometer,
  displayDistanceToMeters,
  metersToDisplayDistance,
} from "./trip-odometer";

dayjs.extend(jalaliday);

const MPS_TO_KMH = 3.6;
const MPS_TO_MPH = 2.2369362920544;

export function isMilesDistanceUnit(unit: string | null | undefined): boolean {
  if (!unit) return false;

  const normalized = unit.toLowerCase();
  return normalized.includes("mile") || normalized.endsWith("mi");
}

export function mpsToDisplaySpeed(mps: number, useMiles: boolean): number {
  return mps * (useMiles ? MPS_TO_MPH : MPS_TO_KMH);
}

export function speedUnitLabel(useMiles: boolean): string {
  return useMiles ? "mph" : "km/h";
}

export function formatTripNumber(
  value: number,
  isRTL: boolean,
  fractionDigits = 0,
): string {
  if (!Number.isFinite(value)) return "--";

  return new Intl.NumberFormat(isRTL ? "fa-IR" : "en-GB", {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(value);
}

export function formatTripDistance(
  meters: number,
  isRTL: boolean,
  useMiles: boolean,
): string {
  return formatTripNumber(metersToDisplayDistance(meters, useMiles), isRTL, 2);
}

export function formatTripSpeed(
  mps: number,
  isRTL: boolean,
  useMiles: boolean,
  fractionDigits = 0,
): string {
  return formatTripNumber(
    mpsToDisplaySpeed(mps, useMiles),
    isRTL,
    fractionDigits,
  );
}

export function formatTripDuration(seconds: number, isRTL: boolean): string {
  const totalSeconds = Math.max(0, Math.round(seconds));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const remainder = totalSeconds % 60;
  const paddedMinutes = String(minutes).padStart(2, "0");
  const paddedSeconds = String(remainder).padStart(2, "0");

  const formatted =
    hours > 0
      ? `${hours}:${paddedMinutes}:${paddedSeconds}`
      : `${paddedMinutes}:${paddedSeconds}`;

  return isRTL ? convertEnglishNumberToPersian(formatted) : formatted;
}

export function formatTripDateTime(date: Date, isRTL: boolean): string {
  const formatted = dayjs(date)
    .calendar(isRTL ? "jalali" : "gregory")
    .locale(isRTL ? "fa" : "en")
    .format("D MMM YYYY - HH:mm");

  return isRTL ? convertEnglishNumberToPersian(formatted) : formatted;
}
