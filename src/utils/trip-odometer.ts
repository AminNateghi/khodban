const METERS_PER_MILE = 1609.344;
const METERS_PER_KILOMETER = 1000;

export function metersToDisplayDistance(
  meters: number,
  useMiles: boolean,
): number {
  return meters / (useMiles ? METERS_PER_MILE : METERS_PER_KILOMETER);
}

export function displayDistanceToMeters(
  distance: number,
  useMiles: boolean,
): number {
  return distance * (useMiles ? METERS_PER_MILE : METERS_PER_KILOMETER);
}

export function calculateEndOdometer(
  startOdometer: number | null,
  distanceMeters: number,
  useMiles: boolean,
): number | null {
  if (startOdometer === null) return null;

  if (
    !Number.isSafeInteger(startOdometer) ||
    startOdometer < 0 ||
    !Number.isFinite(distanceMeters) ||
    distanceMeters < 0
  ) {
    throw new Error("Invalid trip odometer data");
  }

  const endOdometer =
    startOdometer +
    Math.round(metersToDisplayDistance(distanceMeters, useMiles));
  if (!Number.isSafeInteger(endOdometer)) {
    throw new Error("Invalid trip odometer data");
  }

  return endOdometer;
}
