import { useMutation, useQuery } from "@tanstack/react-query";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { tripsRecords, vehiclesRecords } from "@/db/schema";
import type { TripDto } from "@/types/interfaces";
import { calculateEndOdometer, isMilesDistanceUnit } from "@/utils/trip-format";
import { queryClient } from "@/utils/query-client";
import { getActiveVehicleId, useActiveVehicleId } from "./active-vehicle";

export const tripQueryKey = {
  list: ["trip-list"],
  byId: (id: number) => ["trip-get", id],
};

export function useTrips(limit = 8) {
  const { data: vehicleId } = useActiveVehicleId();

  return useQuery({
    queryKey: [...tripQueryKey.list, vehicleId, limit],
    queryFn: () =>
      db
        .select()
        .from(tripsRecords)
        .where(
          and(
            eq(tripsRecords.status, "completed"),
            eq(tripsRecords.vehicleId, vehicleId ?? 1),
          ),
        )
        .orderBy(desc(tripsRecords.startedAt))
        .limit(limit),
    enabled: vehicleId !== undefined,
  });
}

export function useTrip(id: number | null) {
  const { data: vehicleId } = useActiveVehicleId();

  return useQuery({
    queryKey: [...tripQueryKey.byId(id ?? 0), vehicleId],
    queryFn: async () => {
      if (id === null) return null;
      return (
        (await db.query.tripsRecords.findFirst({
          where: and(
            eq(tripsRecords.id, id),
            eq(tripsRecords.vehicleId, vehicleId ?? 1),
          ),
        })) ?? null
      );
    },
    enabled: id !== null && vehicleId !== undefined,
  });
}

export function useUpdateTrip() {
  const { data: vehicleId } = useActiveVehicleId();

  return useMutation({
    mutationFn: async ({
      id,
      ...values
    }: {
      id: number;
    } & Pick<
      TripDto,
      | "name"
      | "startOdometer"
      | "startLocationName"
      | "endLocationName"
      | "note"
    >) => {
      const activeVehicleId = vehicleId ?? (await getActiveVehicleId());
      const trip = await db.query.tripsRecords.findFirst({
        where: and(
          eq(tripsRecords.id, id),
          eq(tripsRecords.vehicleId, activeVehicleId),
          eq(tripsRecords.status, "completed"),
        ),
      });

      if (!trip) {
        throw new Error("Completed trip not found");
      }

      const { startOdometer } = values;
      if (
        startOdometer !== null &&
        (!Number.isSafeInteger(startOdometer) || startOdometer < 0)
      ) {
        throw new Error("Invalid trip odometer readings");
      }

      const vehicle = await db.query.vehiclesRecords.findFirst({
        where: eq(vehiclesRecords.id, trip.vehicleId),
      });
      const endOdometer = calculateEndOdometer(
        startOdometer,
        trip.distanceMeters,
        isMilesDistanceUnit(vehicle?.distanceUnit),
      );

      return db
        .update(tripsRecords)
        .set({
          ...values,
          endOdometer,
          name: values.name?.trim() || null,
          startLocationName: values.startLocationName?.trim() || null,
          endLocationName: values.endLocationName?.trim() || null,
          note: values.note?.trim() || null,
          averageSpeedMps:
            trip.durationSeconds > 0
              ? trip.distanceMeters / trip.durationSeconds
              : 0,
        })
        .where(
          and(
            eq(tripsRecords.id, id),
            eq(tripsRecords.vehicleId, activeVehicleId),
            eq(tripsRecords.status, "completed"),
          ),
        );
    },
    onSuccess: (_result, { id }) => {
      queryClient.invalidateQueries({ queryKey: tripQueryKey.list });
      queryClient.invalidateQueries({ queryKey: tripQueryKey.byId(id) });
    },
  });
}

export function useDeleteTrip() {
  const { data: vehicleId } = useActiveVehicleId();

  return useMutation({
    mutationFn: async (id: number) =>
      db
        .delete(tripsRecords)
        .where(
          and(
            eq(tripsRecords.id, id),
            eq(
              tripsRecords.vehicleId,
              vehicleId ?? (await getActiveVehicleId()),
            ),
            eq(tripsRecords.status, "completed"),
          ),
        ),
    onSuccess: (_result, id) => {
      queryClient.invalidateQueries({ queryKey: tripQueryKey.list });
      queryClient.removeQueries({ queryKey: tripQueryKey.byId(id) });
    },
  });
}
