import { and, desc, eq, sql } from "drizzle-orm";
import * as Location from "expo-location";
import * as TaskManager from "expo-task-manager";
import { Theme } from "@/constants";
import {
  DEFAULT_TRIP_SAMPLING_INTERVAL_SECONDS,
  MAX_TRIP_SAMPLING_INTERVAL_SECONDS,
  MIN_TRIP_SAMPLING_INTERVAL_SECONDS,
} from "@/constants/default-values";
import { db } from "@/db";
import {
  profileRecords,
  tripPointsRecords,
  tripsRecords,
  vehiclesRecords,
} from "@/db/schema";
import { getActiveVehicleId } from "@/repositories/active-vehicle";
import type { TripDto } from "@/types/interfaces";
import { haversineMeters } from "@/utils/geo";
import {
  displayDistanceToMeters,
  isMilesDistanceUnit,
} from "@/utils/trip-format";

export const TRIP_LOCATION_TASK = "khodban-trip-location";

const MOVING_SPEED_THRESHOLD_MPS = 1;
const MOVING_DISTANCE_THRESHOLD_METERS = 8;
const MAX_RECORDED_SPEED_MPS = 100;
const POINT_INSERT_CHUNK_SIZE = 50;

export type TripTrackingMode = "background" | "foreground";

export type TripMetrics = {
  distanceMeters: number;
  durationSeconds: number;
  movingSeconds: number;
  stoppedSeconds: number;
  averageSpeedMps: number;
  maxSpeedMps: number;
  stopCount: number;
  pointCount: number;
  lastSpeedMps: number | null;
  lastAccuracyMeters: number | null;
  lastRecordedAt: Date | null;
};

export type TripTrackingState = {
  isHydrated: boolean;
  activeTrip: TripDto | null;
  metrics: TripMetrics | null;
  trackingMode: TripTrackingMode | null;
};

export type StartTripOptions = {
  notificationTitle: string;
  notificationBody: string;
  startOdometer?: number;
};

export type StartTripResult = {
  trip: TripDto;
  trackingMode: TripTrackingMode;
  backgroundPermissionDenied: boolean;
  backgroundUnavailable: boolean;
};

export type TripTrackingErrorCode =
  | "foreground-permission-denied"
  | "services-disabled"
  | "start-failed";

export class TripTrackingError extends Error {
  readonly code: TripTrackingErrorCode;

  constructor(code: TripTrackingErrorCode, message?: string) {
    super(message ?? code);
    this.name = "TripTrackingError";
    this.code = code;
  }
}

let state: TripTrackingState = {
  isHydrated: false,
  activeTrip: null,
  metrics: null,
  trackingMode: null,
};

const listeners = new Set<() => void>();
let recordQueue: Promise<unknown> = Promise.resolve();

export function subscribeTripTracking(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getTripTrackingState(): TripTrackingState {
  return state;
}

function setState(patch: Partial<TripTrackingState>) {
  state = { ...state, ...patch };
  for (const listener of listeners) {
    listener();
  }
}

function clampSamplingInterval(seconds: number): number {
  return Math.min(
    MAX_TRIP_SAMPLING_INTERVAL_SECONDS,
    Math.max(MIN_TRIP_SAMPLING_INTERVAL_SECONDS, Math.round(seconds)),
  );
}

function minimumDistanceMeters(accuracy: number | null): number {
  const accuracyThreshold = accuracy ? accuracy * 0.25 : 5;
  return Math.min(12, Math.max(2, accuracyThreshold));
}

function resolveSpeedMps(
  location: Location.LocationObject,
  distanceMeters: number,
  deltaSeconds: number,
): number {
  const reportedSpeed = location.coords.speed;
  if (
    typeof reportedSpeed === "number" &&
    Number.isFinite(reportedSpeed) &&
    reportedSpeed >= 0
  ) {
    return Math.min(reportedSpeed, MAX_RECORDED_SPEED_MPS);
  }

  if (deltaSeconds > 0) {
    return Math.min(distanceMeters / deltaSeconds, MAX_RECORDED_SPEED_MPS);
  }

  return 0;
}

function toFiniteOrNull(value: number | null | undefined): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function emptyMetrics(): TripMetrics {
  return {
    distanceMeters: 0,
    durationSeconds: 0,
    movingSeconds: 0,
    stoppedSeconds: 0,
    averageSpeedMps: 0,
    maxSpeedMps: 0,
    stopCount: 0,
    pointCount: 0,
    lastSpeedMps: null,
    lastAccuracyMeters: null,
    lastRecordedAt: null,
  };
}

async function getActiveTripRecord(): Promise<TripDto | null> {
  const [trip] = await db
    .select()
    .from(tripsRecords)
    .where(eq(tripsRecords.status, "active"))
    .orderBy(desc(tripsRecords.startedAt))
    .limit(1);

  return trip ?? null;
}

async function getTripSamplingIntervalSeconds(): Promise<number> {
  const profile = await db.query.profileRecords.findFirst({
    where: eq(profileRecords.id, 1),
  });

  return clampSamplingInterval(
    profile?.tripSamplingIntervalSeconds ??
      DEFAULT_TRIP_SAMPLING_INTERVAL_SECONDS,
  );
}

async function isTripTaskRunning(): Promise<boolean> {
  try {
    return await Location.hasStartedLocationUpdatesAsync(TRIP_LOCATION_TASK);
  } catch (error) {
    console.error("Could not read trip task status", error);
    return false;
  }
}

function buildTaskOptions(
  samplingIntervalSeconds: number,
  options: StartTripOptions,
) {
  return {
    accuracy: Location.Accuracy.BestForNavigation,
    activityType: Location.ActivityType.AutomotiveNavigation,
    timeInterval: samplingIntervalSeconds * 1000,
    distanceInterval: 0,
    deferredUpdatesDistance: 0,
    deferredUpdatesInterval: 0,
    pausesUpdatesAutomatically: false,
    foregroundService: {
      notificationTitle: options.notificationTitle,
      notificationBody: options.notificationBody,
      notificationColor: Theme.primary,
      killServiceOnDestroy: false,
    },
  };
}

async function startTask(
  samplingIntervalSeconds: number,
  options: StartTripOptions,
): Promise<void> {
  await Location.startLocationUpdatesAsync(
    TRIP_LOCATION_TASK,
    buildTaskOptions(samplingIntervalSeconds, options),
  );
}

async function stopTask(): Promise<void> {
  if (!(await isTripTaskRunning())) return;

  try {
    await Location.stopLocationUpdatesAsync(TRIP_LOCATION_TASK);
  } catch (error) {
    console.error("Could not stop trip location updates", error);
  }
}

async function ensureLocationPermissions(): Promise<{
  backgroundGranted: boolean;
  backgroundAvailable: boolean;
}> {
  if (!(await Location.hasServicesEnabledAsync())) {
    throw new TripTrackingError("services-disabled");
  }

  let foregroundPermission = await Location.getForegroundPermissionsAsync();
  if (foregroundPermission.status !== "granted") {
    foregroundPermission = await Location.requestForegroundPermissionsAsync();
  }
  if (foregroundPermission.status !== "granted") {
    throw new TripTrackingError("foreground-permission-denied");
  }

  const backgroundAvailable = await TaskManager.isAvailableAsync();
  if (!backgroundAvailable) {
    return { backgroundGranted: false, backgroundAvailable: false };
  }

  try {
    let backgroundPermission = await Location.getBackgroundPermissionsAsync();
    if (backgroundPermission.status !== "granted") {
      backgroundPermission = await Location.requestBackgroundPermissionsAsync();
    }

    return {
      backgroundGranted: backgroundPermission.status === "granted",
      backgroundAvailable: true,
    };
  } catch (error) {
    console.error("Could not request background location permission", error);
    return { backgroundGranted: false, backgroundAvailable: true };
  }
}

async function resumeTaskIfPossible(
  trip: TripDto,
  options: StartTripOptions,
): Promise<TripTrackingMode> {
  if (await isTripTaskRunning()) return "background";

  try {
    const [foregroundPermission, backgroundPermission] = await Promise.all([
      Location.getForegroundPermissionsAsync(),
      Location.getBackgroundPermissionsAsync(),
    ]);

    if (
      foregroundPermission.status !== "granted" ||
      backgroundPermission.status !== "granted"
    ) {
      return "foreground";
    }

    await startTask(trip.samplingIntervalSeconds, options);
    return "background";
  } catch (error) {
    console.error("Could not resume trip location updates", error);
    return "foreground";
  }
}

async function readAggregateMetrics(tripId: number) {
  const [aggregate] = await db
    .select({
      distanceMeters: sql<number>`coalesce(sum(${tripPointsRecords.distanceFromPreviousMeters}), 0)`,
      movingSeconds: sql<number>`coalesce(sum(case when ${tripPointsRecords.isMoving} = 1 then ${tripPointsRecords.deltaSeconds} else 0 end), 0)`,
      stoppedSeconds: sql<number>`coalesce(sum(case when ${tripPointsRecords.isMoving} = 0 then ${tripPointsRecords.deltaSeconds} else 0 end), 0)`,
      maxSpeedMps: sql<number>`coalesce(max(${tripPointsRecords.speedMps}), 0)`,
      pointCount: sql<number>`count(*)`,
    })
    .from(tripPointsRecords)
    .where(eq(tripPointsRecords.tripId, tripId));

  const [lastPoint] = await db
    .select()
    .from(tripPointsRecords)
    .where(eq(tripPointsRecords.tripId, tripId))
    .orderBy(desc(tripPointsRecords.recordedAt), desc(tripPointsRecords.id))
    .limit(1);

  return {
    distanceMeters: Number(aggregate?.distanceMeters ?? 0),
    movingSeconds: Number(aggregate?.movingSeconds ?? 0),
    stoppedSeconds: Number(aggregate?.stoppedSeconds ?? 0),
    maxSpeedMps: Number(aggregate?.maxSpeedMps ?? 0),
    pointCount: Number(aggregate?.pointCount ?? 0),
    lastSpeedMps: lastPoint?.speedMps ?? null,
    lastAccuracyMeters: lastPoint?.accuracyMeters ?? null,
    lastRecordedAt: lastPoint?.recordedAt ?? null,
  };
}

async function readTripMetrics(trip: TripDto): Promise<TripMetrics> {
  const aggregate = await readAggregateMetrics(trip.id);
  const averageSpeedMps =
    trip.durationSeconds > 0
      ? aggregate.distanceMeters / trip.durationSeconds
      : 0;

  return {
    ...aggregate,
    durationSeconds: trip.durationSeconds,
    averageSpeedMps,
    stopCount: trip.stopCount,
  };
}

async function refreshTripMetrics(tripId: number): Promise<TripMetrics | null> {
  const [trip] = await db
    .select()
    .from(tripsRecords)
    .where(eq(tripsRecords.id, tripId))
    .limit(1);
  if (!trip) return null;

  const aggregate = await readAggregateMetrics(tripId);
  const durationSeconds = trip.endedAt
    ? trip.durationSeconds
    : Math.max(0, Math.round((Date.now() - trip.startedAt.getTime()) / 1000));
  const averageSpeedMps =
    durationSeconds > 0 ? aggregate.distanceMeters / durationSeconds : 0;

  const [updatedTrip] = await db
    .update(tripsRecords)
    .set({
      distanceMeters: aggregate.distanceMeters,
      movingSeconds: aggregate.movingSeconds,
      stoppedSeconds: aggregate.stoppedSeconds,
      maxSpeedMps: aggregate.maxSpeedMps,
      durationSeconds,
      averageSpeedMps,
    })
    .where(eq(tripsRecords.id, tripId))
    .returning();

  const metrics: TripMetrics = {
    ...aggregate,
    durationSeconds,
    averageSpeedMps,
    stopCount: updatedTrip?.stopCount ?? trip.stopCount,
  };

  setState({
    activeTrip: updatedTrip ?? trip,
    metrics,
    isHydrated: true,
  });

  return metrics;
}

export async function hydrateTripState(
  options?: StartTripOptions,
): Promise<TripTrackingState> {
  if (state.activeTrip) return state;

  const trip = await getActiveTripRecord();
  if (!trip) {
    await stopTask();
    setState({
      isHydrated: true,
      activeTrip: null,
      metrics: null,
      trackingMode: null,
    });
    return state;
  }

  const trackingMode = options
    ? await resumeTaskIfPossible(trip, options)
    : "foreground";
  const metrics = await readTripMetrics(trip);

  setState({
    isHydrated: true,
    activeTrip: trip,
    metrics,
    trackingMode,
  });

  return state;
}

export async function startTrip(
  options: StartTripOptions,
): Promise<StartTripResult> {
  if (
    options.startOdometer !== undefined &&
    (!Number.isSafeInteger(options.startOdometer) || options.startOdometer < 0)
  ) {
    throw new TripTrackingError("start-failed", "Invalid starting odometer");
  }

  const existingTrip = await getActiveTripRecord();
  if (existingTrip) {
    const trackingMode = await resumeTaskIfPossible(existingTrip, options);
    const metrics = await readTripMetrics(existingTrip);
    setState({
      isHydrated: true,
      activeTrip: existingTrip,
      metrics,
      trackingMode,
    });

    return {
      trip: existingTrip,
      trackingMode,
      backgroundPermissionDenied: false,
      backgroundUnavailable: false,
    };
  }

  let permission: Awaited<ReturnType<typeof ensureLocationPermissions>>;
  try {
    permission = await ensureLocationPermissions();
  } catch (error) {
    if (error instanceof TripTrackingError) throw error;
    throw new TripTrackingError("start-failed", String(error));
  }

  const samplingIntervalSeconds = await getTripSamplingIntervalSeconds();
  const vehicleId = await getActiveVehicleId();
  const [trip] = await db
    .insert(tripsRecords)
    .values({
      vehicleId,
      startedAt: new Date(),
      startOdometer: options.startOdometer ?? null,
      status: "active",
      samplingIntervalSeconds,
    })
    .returning();

  if (!trip) {
    throw new TripTrackingError("start-failed", "Trip could not be created");
  }

  let trackingMode: TripTrackingMode = "foreground";
  let backgroundStartFailed = false;
  if (permission.backgroundGranted) {
    try {
      await startTask(samplingIntervalSeconds, options);
      trackingMode = "background";
    } catch (error) {
      backgroundStartFailed = true;
      console.error("Could not start background trip tracking", error);
    }
  }

  setState({
    isHydrated: true,
    activeTrip: trip,
    metrics: emptyMetrics(),
    trackingMode,
  });

  return {
    trip,
    trackingMode,
    backgroundPermissionDenied:
      permission.backgroundAvailable && !permission.backgroundGranted,
    backgroundUnavailable:
      !permission.backgroundAvailable || backgroundStartFailed,
  };
}

async function recordTripLocationsInternal(
  locations: Location.LocationObject[],
): Promise<void> {
  const result = await db.transaction(async (tx) => {
    const [trip] = await tx
      .select()
      .from(tripsRecords)
      .where(eq(tripsRecords.status, "active"))
      .orderBy(desc(tripsRecords.startedAt))
      .limit(1);
    if (!trip) return null;

    const [lastPoint] = await tx
      .select()
      .from(tripPointsRecords)
      .where(eq(tripPointsRecords.tripId, trip.id))
      .orderBy(desc(tripPointsRecords.recordedAt), desc(tripPointsRecords.id))
      .limit(1);

    let previous = lastPoint
      ? {
          latitude: lastPoint.latitude,
          longitude: lastPoint.longitude,
          recordedAt: lastPoint.recordedAt,
          isMoving: lastPoint.isMoving,
        }
      : null;
    let previousWasMoving = lastPoint?.isMoving ?? false;
    let stopCount = trip.stopCount;
    const rows: (typeof tripPointsRecords.$inferInsert)[] = [];

    for (const location of locations) {
      const recordedAt = new Date(location.timestamp);
      if (Number.isNaN(recordedAt.getTime())) continue;
      if (previous && recordedAt.getTime() <= previous.recordedAt.getTime()) {
        continue;
      }

      const deltaSeconds = previous
        ? Math.max(
            0,
            (recordedAt.getTime() - previous.recordedAt.getTime()) / 1000,
          )
        : 0;
      const rawDistance = previous
        ? haversineMeters(
            previous.latitude,
            previous.longitude,
            location.coords.latitude,
            location.coords.longitude,
          )
        : 0;
      const accuracy = toFiniteOrNull(location.coords.accuracy);
      const distanceMeters =
        rawDistance >= minimumDistanceMeters(accuracy) ? rawDistance : 0;
      const speedMps = resolveSpeedMps(location, distanceMeters, deltaSeconds);
      const isMoving =
        speedMps >= MOVING_SPEED_THRESHOLD_MPS ||
        distanceMeters >= MOVING_DISTANCE_THRESHOLD_METERS;

      if (!isMoving && previousWasMoving) {
        stopCount += 1;
      }
      previousWasMoving = isMoving;

      rows.push({
        tripId: trip.id,
        recordedAt,
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        speedMps,
        accuracyMeters: accuracy,
        altitudeMeters: toFiniteOrNull(location.coords.altitude),
        heading: toFiniteOrNull(location.coords.heading),
        distanceFromPreviousMeters: distanceMeters,
        deltaSeconds: Math.max(0, Math.round(deltaSeconds)),
        isMoving,
      });

      previous = {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        recordedAt,
        isMoving,
      };
    }

    if (rows.length > 0) {
      for (
        let index = 0;
        index < rows.length;
        index += POINT_INSERT_CHUNK_SIZE
      ) {
        await tx
          .insert(tripPointsRecords)
          .values(rows.slice(index, index + POINT_INSERT_CHUNK_SIZE));
      }
    }

    await tx
      .update(tripsRecords)
      .set({
        stopCount,
        durationSeconds: Math.max(
          0,
          Math.round((Date.now() - trip.startedAt.getTime()) / 1000),
        ),
      })
      .where(eq(tripsRecords.id, trip.id));

    return { tripId: trip.id };
  });

  if (result) {
    await refreshTripMetrics(result.tripId);
  }
}

export function recordTripLocations(
  locations: Location.LocationObject[],
): Promise<void> {
  const run = recordQueue.then(
    () => recordTripLocationsInternal(locations),
    () => recordTripLocationsInternal(locations),
  );
  recordQueue = run.catch(() => undefined);
  return run;
}

async function endTripInternal(finalOdometer: number): Promise<TripDto | null> {
  const trip = await getActiveTripRecord();
  if (!trip) {
    setState({
      isHydrated: true,
      activeTrip: null,
      metrics: null,
      trackingMode: null,
    });
    return null;
  }

  if (
    !Number.isSafeInteger(finalOdometer) ||
    finalOdometer < 0 ||
    (trip.startOdometer !== null && finalOdometer < trip.startOdometer)
  ) {
    throw new Error("Invalid final odometer");
  }

  await stopTask();

  const endedAt = new Date();
  const durationSeconds = Math.max(
    0,
    Math.round((endedAt.getTime() - trip.startedAt.getTime()) / 1000),
  );
  const aggregate = await readAggregateMetrics(trip.id);
  const vehicle = await db.query.vehiclesRecords.findFirst({
    where: eq(vehiclesRecords.id, trip.vehicleId),
  });
  const distanceMeters =
    trip.startOdometer === null
      ? aggregate.distanceMeters
      : displayDistanceToMeters(
          finalOdometer - trip.startOdometer,
          isMilesDistanceUnit(vehicle?.distanceUnit),
        );

  const [completedTrip] = await db
    .update(tripsRecords)
    .set({
      status: "completed",
      endedAt,
      endOdometer: finalOdometer,
      durationSeconds,
      distanceMeters,
      movingSeconds: aggregate.movingSeconds,
      stoppedSeconds: aggregate.stoppedSeconds,
      maxSpeedMps: aggregate.maxSpeedMps,
      averageSpeedMps:
        durationSeconds > 0 ? distanceMeters / durationSeconds : 0,
    })
    .where(and(eq(tripsRecords.id, trip.id), eq(tripsRecords.status, "active")))
    .returning();

  setState({
    isHydrated: true,
    activeTrip: null,
    metrics: null,
    trackingMode: null,
  });

  return completedTrip ?? null;
}

export function endTrip(finalOdometer: number): Promise<TripDto | null> {
  const run = recordQueue.then(
    () => endTripInternal(finalOdometer),
    () => endTripInternal(finalOdometer),
  );
  recordQueue = run.catch(() => undefined);
  return run;
}
