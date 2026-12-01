import * as Notifications from "expo-notifications";
import { eq } from "drizzle-orm";
import { Platform } from "react-native";
import { db } from "@/db";
import { profileRecords } from "@/db/schema";
import { getTranslation } from "@/languages/translation";

const MAINTENANCE_NOTIFICATION_TYPE = "maintenanceCheckIn";
const MAINTENANCE_NOTIFICATION_CHANNEL_ID = "maintenance-check-in";

async function removeMaintenanceNotifications(): Promise<void> {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  const scheduledNotifications = scheduled.filter(
    (notification) =>
      notification.content.data?.notificationType ===
      MAINTENANCE_NOTIFICATION_TYPE,
  );
  await Promise.all(
    scheduledNotifications.map((notification) =>
      Notifications.cancelScheduledNotificationAsync(notification.identifier),
    ),
  );

  const presented = await Notifications.getPresentedNotificationsAsync();
  const presentedNotifications = presented.filter(
    (notification) =>
      notification.request.content.data?.notificationType ===
      MAINTENANCE_NOTIFICATION_TYPE,
  );
  await Promise.all(
    presentedNotifications.map((notification) =>
      Notifications.dismissNotificationAsync(notification.request.identifier),
    ),
  );
}

export async function syncMaintenanceNotification(
  enabled: boolean,
  intervalDays: number,
  requestPermission = false,
): Promise<boolean> {
  if (Platform.OS === "web") return true;

  await removeMaintenanceNotifications();
  if (!enabled) return true;

  const profile = await db.query.profileRecords.findFirst({
    where: eq(profileRecords.id, 1),
  });
  const language = profile?.language ?? "fa";

  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync(
      MAINTENANCE_NOTIFICATION_CHANNEL_ID,
      {
        name: getTranslation(language, "settings.maintenanceNotification"),
        importance: Notifications.AndroidImportance.DEFAULT,
      },
    );
  }

  const permission = await Notifications.getPermissionsAsync();
  const requested =
    permission.granted || !requestPermission
      ? permission
      : await Notifications.requestPermissionsAsync();
  if (!requested.granted) return false;

  await Notifications.scheduleNotificationAsync({
    content: {
      title: getTranslation(language, "settings.maintenanceNotification"),
      body: getTranslation(language, "settings.maintenanceNotificationBody"),
      data: { notificationType: MAINTENANCE_NOTIFICATION_TYPE },
      ...(Platform.OS === "android"
        ? { channelId: MAINTENANCE_NOTIFICATION_CHANNEL_ID }
        : {}),
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: intervalDays * 24 * 60 * 60,
      repeats: true,
      ...(Platform.OS === "android"
        ? { channelId: MAINTENANCE_NOTIFICATION_CHANNEL_ID }
        : {}),
    },
  });

  return true;
}
