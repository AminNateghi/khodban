import type * as Location from "expo-location";
import * as TaskManager from "expo-task-manager";
import { recordTripLocations, TRIP_LOCATION_TASK } from "./trip-tracker";

type TripLocationTaskData = {
  locations: Location.LocationObject[];
};

TaskManager.defineTask<TripLocationTaskData>(
  TRIP_LOCATION_TASK,
  async ({ data, error }) => {
    if (error) {
      console.error("Trip location task failed", error);
      return;
    }

    if (!data?.locations || data.locations.length === 0) {
      return;
    }

    try {
      await recordTripLocations(data.locations);
    } catch (taskError) {
      console.error("Could not record trip locations", taskError);
    }
  },
);
