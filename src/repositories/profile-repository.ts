import { useMutation, useQuery } from "@tanstack/react-query";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import {
  expensesRecords,
  fuelsRecords,
  profileRecords,
  remindersRecords,
  servicesRecords,
  tripPointsRecords,
  tripsRecords,
} from "@/db/schema";
import type { LanguageType } from "@/types/interfaces";
import {
  MAX_TRIP_SAMPLING_INTERVAL_SECONDS,
  MIN_TRIP_SAMPLING_INTERVAL_SECONDS,
} from "@/constants";
import { queryClient } from "../utils/query-client";
import { remindersQueryKey } from "./reminder-repository";
import { expenseQueryKey } from "./expense-repository";
import { fuelQueryKey } from "./fuel-repository";
import { serviceQueryKey } from "./service-repository";
import { tripQueryKey } from "./trip-repository";
import {
  refreshReminderNotifications,
  removeAllReminderNotifications,
} from "@/utils/reminder-notifications";
import { syncMaintenanceNotification } from "@/utils/maintenance-notifications";

export const profileQueryKey = {
  profile: ["profile"],
};

export function useSaveProfileName() {
  return useMutation({
    mutationFn: async (fullName: string) =>
      await db.update(profileRecords).set({
        id: 1,
        fullName,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: profileQueryKey.profile });
    },
  });
}

export function useSaveProfileLanguage() {
  return useMutation({
    mutationFn: async (language: LanguageType) =>
      await db.update(profileRecords).set({
        id: 1,
        language,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: profileQueryKey.profile });
    },
  });
}

export function useSaveMaintenanceNotificationSettings() {
  return useMutation({
    mutationFn: async ({
      enabled,
      intervalDays,
      time,
      requestPermission = false,
    }: {
      enabled: boolean;
      intervalDays: number;
      time: string;
      requestPermission?: boolean;
    }) => {
      const previous = await db.query.profileRecords.findFirst({
        where: eq(profileRecords.id, 1),
      });
      if (!previous) throw new Error("Profile settings not found");

      try {
        const notificationPermissionGranted = await syncMaintenanceNotification(
          enabled,
          intervalDays,
          time,
          requestPermission,
        );
        await db
          .update(profileRecords)
          .set({
            maintenanceNotificationsEnabled:
              enabled && notificationPermissionGranted,
            maintenanceNotificationIntervalDays: intervalDays,
            maintenanceNotificationTime: time,
          })
          .where(eq(profileRecords.id, 1));

        return { notificationPermissionGranted };
      } catch (error) {
        await syncMaintenanceNotification(
          previous.maintenanceNotificationsEnabled,
          previous.maintenanceNotificationIntervalDays,
          previous.maintenanceNotificationTime,
        );
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: profileQueryKey.profile });
    },
  });
}

export function useSaveTripSamplingInterval() {
  return useMutation({
    mutationFn: async (seconds: number) => {
      const samplingIntervalSeconds = Math.min(
        MAX_TRIP_SAMPLING_INTERVAL_SECONDS,
        Math.max(MIN_TRIP_SAMPLING_INTERVAL_SECONDS, Math.round(seconds)),
      );
      await db
        .update(profileRecords)
        .set({ tripSamplingIntervalSeconds: samplingIntervalSeconds })
        .where(eq(profileRecords.id, 1));

      return samplingIntervalSeconds;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: profileQueryKey.profile });
    },
  });
}

export function useSaveKeepScreenAwakeDuringTrip() {
  return useMutation({
    mutationFn: async (enabled: boolean) => {
      await db
        .update(profileRecords)
        .set({ keepScreenAwakeDuringTrip: enabled })
        .where(eq(profileRecords.id, 1));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: profileQueryKey.profile });
    },
  });
}

export function useSaveReminderNotificationsEnabled() {
  return useMutation({
    mutationFn: async (enabled: boolean) => {
      await db
        .update(profileRecords)
        .set({ reminderNotificationsEnabled: enabled })
        .where(eq(profileRecords.id, 1));

      if (!enabled) {
        await removeAllReminderNotifications();
        return {
          notificationPermissionGranted: true,
          notificationSyncFailed: false,
        };
      }

      const reminders = await db.select().from(remindersRecords);
      return refreshReminderNotifications(reminders);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: profileQueryKey.profile });
    },
    onError: () => {
      queryClient.invalidateQueries({ queryKey: profileQueryKey.profile });
    },
  });
}

export function useCompleteOnboarding() {
  return useMutation({
    mutationFn: async () =>
      await db.update(profileRecords).set({
        id: 1,
        onboarding: true,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: profileQueryKey.profile });
    },
  });
}

export function useGetProfile() {
  return useQuery({
    queryKey: profileQueryKey.profile,
    queryFn: async () => {
      const profile = await db.query.profileRecords.findFirst({
        where: eq(profileRecords.id, 1),
      });

      if (profile) {
        return profile;
      }

      const [created] = await db
        .insert(profileRecords)
        .values({
          id: 1,
          fullName: "بدون اسم",
          language: "fa",
          activeVehicleId: 1,
        })
        .returning();

      return created;
    },
  });
}

export function useResetAllData() {
  return useMutation({
    mutationFn: async () => {
      await db.transaction(async (tx) => {
        await tx.delete(tripPointsRecords);
        await tx.delete(tripsRecords);
        await tx.delete(remindersRecords);
        await tx.delete(expensesRecords);
        await tx.delete(servicesRecords);
        await tx.delete(fuelsRecords);
      });
      await removeAllReminderNotifications();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: remindersQueryKey.list });
      queryClient.invalidateQueries({ queryKey: expenseQueryKey.list });
      queryClient.invalidateQueries({ queryKey: fuelQueryKey.list });
      queryClient.invalidateQueries({ queryKey: serviceQueryKey.list });
      queryClient.invalidateQueries({ queryKey: tripQueryKey.list });
    },
  });
}
