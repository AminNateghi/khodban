import { asc, eq } from "drizzle-orm";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { db } from "@/db";
import { tripPointsRecords, tripsRecords, vehiclesRecords } from "@/db/schema";

function csvCell(value: unknown): string {
  if (value === null || value === undefined) return "";

  const text = String(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function csvRow(values: unknown[]): string {
  return values.map(csvCell).join(",");
}

export async function exportTripToCsv(
  tripId: number,
  dialogTitle: string,
): Promise<void> {
  const [trip] = await db
    .select()
    .from(tripsRecords)
    .where(eq(tripsRecords.id, tripId))
    .limit(1);

  if (!trip) {
    throw new Error("Trip not found");
  }

  const [vehicle] = await db
    .select()
    .from(vehiclesRecords)
    .where(eq(vehiclesRecords.id, trip.vehicleId))
    .limit(1);

  const points = await db
    .select()
    .from(tripPointsRecords)
    .where(eq(tripPointsRecords.tripId, tripId))
    .orderBy(asc(tripPointsRecords.recordedAt), asc(tripPointsRecords.id));

  const lines = [
    "# Khodban trip export",
    csvRow(["trip_id", trip.id]),
    csvRow(["vehicle", vehicle?.customName ?? ""]),
    csvRow(["trip_name", trip.name ?? ""]),
    csvRow(["started_at", trip.startedAt.toISOString()]),
    csvRow(["ended_at", trip.endedAt?.toISOString() ?? ""]),
    csvRow(["start_location", trip.startLocationName ?? ""]),
    csvRow(["end_location", trip.endLocationName ?? ""]),
    csvRow(["start_odometer", trip.startOdometer ?? ""]),
    csvRow(["end_odometer", trip.endOdometer ?? ""]),
    csvRow(["note", trip.note ?? ""]),
    csvRow(["duration_seconds", trip.durationSeconds]),
    csvRow(["distance_meters", trip.distanceMeters.toFixed(2)]),
    csvRow(["average_speed_mps", trip.averageSpeedMps.toFixed(3)]),
    csvRow(["max_speed_mps", trip.maxSpeedMps.toFixed(3)]),
    csvRow(["moving_seconds", trip.movingSeconds]),
    csvRow(["stopped_seconds", trip.stoppedSeconds]),
    csvRow(["stop_count", trip.stopCount]),
    csvRow(["sampling_interval_seconds", trip.samplingIntervalSeconds]),
    "",
    csvRow([
      "recorded_at",
      "latitude",
      "longitude",
      "speed_mps",
      "accuracy_meters",
      "altitude_meters",
      "heading",
      "distance_from_previous_meters",
      "delta_seconds",
      "is_moving",
    ]),
    ...points.map((point) =>
      csvRow([
        point.recordedAt.toISOString(),
        point.latitude,
        point.longitude,
        point.speedMps.toFixed(3),
        point.accuracyMeters?.toFixed(2) ?? "",
        point.altitudeMeters?.toFixed(2) ?? "",
        point.heading?.toFixed(2) ?? "",
        point.distanceFromPreviousMeters.toFixed(2),
        point.deltaSeconds,
        point.isMoving ? 1 : 0,
      ]),
    ),
  ];

  const csv = lines.join("\r\n");
  const timestamp = trip.startedAt
    .toISOString()
    .replace(/[:.]/g, "-")
    .slice(0, 19);
  const file = new File(
    Paths.cache,
    `khodban-trip-${trip.id}-${timestamp}.csv`,
  );
  file.create({ overwrite: true });
  await file.write(csv);

  if (!(await Sharing.isAvailableAsync())) {
    throw new Error("File sharing is not available");
  }

  await Sharing.shareAsync(file.uri, {
    dialogTitle,
    mimeType: "text/csv",
  });
}
