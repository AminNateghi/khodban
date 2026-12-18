export const DEFAULT_CRUISE_SPEED_KMH = 80;
export const CRUISE_SPEED_OPTIONS_KMH = [80, 90, 100, 110] as const;
export const CRUISE_SPEED_STEP_KMH = 5;

export function exceedsCruiseSpeed(
  currentSpeedKmh: number | null,
  cruiseSpeedKmh: number,
): boolean {
  return (
    currentSpeedKmh !== null &&
    Number.isFinite(currentSpeedKmh) &&
    currentSpeedKmh > cruiseSpeedKmh
  );
}

export function adjustCruiseSpeed(
  currentSpeedKmh: number,
  direction: -1 | 1,
): number {
  return Math.max(0, currentSpeedKmh + direction * CRUISE_SPEED_STEP_KMH);
}
