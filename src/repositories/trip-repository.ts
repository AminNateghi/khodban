import { useMutation, useQuery } from "@tanstack/react-query";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { tripsRecords } from "@/db/schema";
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
