import { useQuery } from "@tanstack/react-query";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { tripsRecords } from "@/db/schema";
import { useActiveVehicleId } from "./active-vehicle";

export const tripQueryKey = {
  list: ["trip-list"],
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
