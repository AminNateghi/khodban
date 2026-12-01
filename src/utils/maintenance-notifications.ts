import * as Notifications from "expo-notifications";
import { eq } from "drizzle-orm";
import { Platform } from "react-native";
import { db } from "@/db";
import { profileRecords } from "@/db/schema";
import { getTranslation } from "@/languages/translation";

const MAINTENANCE_NOTIFICATION_TYPE = "maintenanceCheckIn";
const MAINTENANCE_NOTIFICATION_CHANNEL_ID = "maintenance-check-in";
const MAX_SCHEDULED_NOTIFICATIONS = 64;
const MAX_MAINTENANCE_NOTIFICATION_QUEUE = 60;

function getTimeParts(time: string) {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(time);
  if (!match) throw new Error("Invalid maintenance notification time");

  return { hour: Number(match[1]), minute: Number(match[2]) };
}

function advanceNotificationDate(
  date: Date,
  intervalDays: number,
  time: { hour: number; minute: number },
) {
  const nextDate = new Date(date);
  nextDate.setDate(nextDate.getDate() + intervalDays);
  nextDate.setHours(time.hour, time.minute, 0, 0);
  return nextDate;
}

function getFirstNotificationDate(
  intervalDays: number,
  time: { hour: number; minute: number },
) {
  return advanceNotificationDate(new Date(), intervalDays, time);
}

async function saveNextMaintenanceNotificationDate(nextAt: number | null) {
  await db
    .update(profileRecords)
    .set({ maintenanceNotificationNextAt: nextAt })
    .where(eq(profileRecords.id, 1));
}

async function scheduleMaintenanceNotificationQueue(
  nextDate: Date,
  intervalDays: number,
  time: { hour: number; minute: number },
  count: number,
  language: "en" | "fa",
) {
  let scheduledDate = nextDate;

  for (let index = 0; index < count; index++) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: getTranslation(language, "settings.maintenanceNotification"),
        body: getTranslation(language, "settings.maintenanceNotificationBody"),
        data: {
          notificationType: MAINTENANCE_NOTIFICATION_TYPE,
          maintenanceScheduledAt: scheduledDate.getTime(),
        },
        ...(Platform.OS === "android"
          ? { channelId: MAINTENANCE_NOTIFICATION_CHANNEL_ID }
          : {}),
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: scheduledDate,
        ...(Platform.OS === "android"
          ? { channelId: MAINTENANCE_NOTIFICATION_CHANNEL_ID }
          : {}),
      },
    });
    scheduledDate = advanceNotificationDate(scheduledDate, intervalDays, time);
  }

  return scheduledDate.getTime();
}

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
  time: string,
  requestPermission = false,
): Promise<boolean> {
  if (Platform.OS === "web") return true;

  await removeMaintenanceNotifications();
  if (!enabled) {
    await saveNextMaintenanceNotificationDate(null);
    return true;
  }

  const profile = await db.query.profileRecords.findFirst({
    where: eq(profileRecords.id, 1),
  });
  const language = profile?.language ?? "fa";
  const timeParts = getTimeParts(time);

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
  if (!requested.granted) {
    await saveNextMaintenanceNotificationDate(null);
    return false;
  }

  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  const slots = Math.min(
    MAX_MAINTENANCE_NOTIFICATION_QUEUE,
    Math.max(0, MAX_SCHEDULED_NOTIFICATIONS - scheduled.length),
  );
  const firstDate = getFirstNotificationDate(intervalDays, timeParts);
  const nextAt =
    slots > 0
      ? await scheduleMaintenanceNotificationQueue(
          firstDate,
          intervalDays,
          timeParts,
          slots,
          language,
        )
      : firstDate.getTime();
  await saveNextMaintenanceNotificationDate(nextAt);

  return true;
}

export async function refreshMaintenanceNotificationQueue(): Promise<void> {
  if (Platform.OS === "web") return;

  const profile = await db.query.profileRecords.findFirst({
    where: eq(profileRecords.id, 1),
  });
  if (!profile) return;

  if (!profile.maintenanceNotificationsEnabled) {
    if (profile.maintenanceNotificationNextAt !== null) {
      await saveNextMaintenanceNotificationDate(null);
    }
    return;
  }

  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  const maintenanceNotifications = scheduled.filter(
    (notification) =>
      notification.content.data?.notificationType ===
      MAINTENANCE_NOTIFICATION_TYPE,
  );
  const legacyNotifications = maintenanceNotifications.filter(
    (notification) =>
      typeof notification.content.data?.maintenanceScheduledAt !== "number",
  );

  if (legacyNotifications.length > 0) {
    await Promise.all(
      maintenanceNotifications.map((notification) =>
        Notifications.cancelScheduledNotificationAsync(notification.identifier),
      ),
    );
  }

  const currentScheduledCount =
    scheduled.length -
    (legacyNotifications.length > 0 ? maintenanceNotifications.length : 0);
  const pendingMaintenanceCount =
    legacyNotifications.length > 0 ? 0 : maintenanceNotifications.length;
  const slots = Math.min(
    MAX_MAINTENANCE_NOTIFICATION_QUEUE - pendingMaintenanceCount,
    Math.max(0, MAX_SCHEDULED_NOTIFICATIONS - currentScheduledCount),
  );

  const time = getTimeParts(profile.maintenanceNotificationTime);
  let nextDate =
    legacyNotifications.length > 0 ||
    profile.maintenanceNotificationNextAt === null
      ? getFirstNotificationDate(
          profile.maintenanceNotificationIntervalDays,
          time,
        )
      : new Date(profile.maintenanceNotificationNextAt);

  const now = new Date();
  while (nextDate <= now) {
    nextDate = advanceNotificationDate(
      nextDate,
      profile.maintenanceNotificationIntervalDays,
      time,
    );
  }

  if (slots <= 0) {
    await saveNextMaintenanceNotificationDate(nextDate.getTime());
    return;
  }

  const nextAt = await scheduleMaintenanceNotificationQueue(
    nextDate,
    profile.maintenanceNotificationIntervalDays,
    time,
    slots,
    profile.language ?? "fa",
  );
  await saveNextMaintenanceNotificationDate(nextAt);
}
