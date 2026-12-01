import { useEffect, useState } from "react";
import { Alert, Platform } from "react-native";
import { Card } from "@/components/Card";
import { SelectPicker } from "@/components/SelectPicker";
import { SwitchToggle } from "@/components/SwitchToggle";
import { useTranslation } from "@/languages/useTranslation";
import {
  useGetProfile,
  useSaveMaintenanceNotificationSettings,
  useSaveReminderNotificationsEnabled,
} from "@/repositories/profile-repository";

export function NotificationSettings() {
  const { t } = useTranslation();
  const { data: profile } = useGetProfile();
  const saveSettings = useSaveMaintenanceNotificationSettings();
  const saveReminderNotifications = useSaveReminderNotificationsEnabled();
  const [enabled, setEnabled] = useState(false);
  const [intervalDays, setIntervalDays] = useState(4);
  const [reminderNotificationsEnabled, setReminderNotificationsEnabled] =
    useState(true);

  useEffect(() => {
    if (!profile) return;
    setEnabled(profile.maintenanceNotificationsEnabled);
    setIntervalDays(profile.maintenanceNotificationIntervalDays);
    setReminderNotificationsEnabled(profile.reminderNotificationsEnabled);
  }, [profile]);

  if (Platform.OS === "web" || !profile) return null;

  const updateSettings = (
    nextEnabled: boolean,
    nextIntervalDays: number,
    requestPermission = false,
  ) => {
    if (saveSettings.isPending) return;

    setEnabled(nextEnabled);
    setIntervalDays(nextIntervalDays);
    saveSettings.mutate(
      {
        enabled: nextEnabled,
        intervalDays: nextIntervalDays,
        requestPermission,
      },
      {
        onSuccess: ({ notificationPermissionGranted }) => {
          if (!notificationPermissionGranted) {
            setEnabled(false);
            Alert.alert(
              t("settings.maintenanceNotification"),
              t("settings.maintenanceNotificationPermissionDenied"),
            );
          }
        },
        onError: () => {
          setEnabled(profile.maintenanceNotificationsEnabled);
          setIntervalDays(profile.maintenanceNotificationIntervalDays);
          Alert.alert(
            t("settings.maintenanceNotification"),
            t("settings.maintenanceNotificationError"),
          );
        },
      },
    );
  };

  const updateReminderNotifications = (nextEnabled: boolean) => {
    if (saveReminderNotifications.isPending) return;

    setReminderNotificationsEnabled(nextEnabled);
    saveReminderNotifications.mutate(nextEnabled, {
      onSuccess: (result) => {
        if (result.notificationSyncFailed) {
          Alert.alert(
            t("settings.notificationsTitle"),
            t("reminders.notificationError"),
          );
        } else if (!result.notificationPermissionGranted) {
          Alert.alert(
            t("settings.notificationsTitle"),
            t("reminders.notificationPermissionDenied"),
          );
        }
      },
      onError: () => {
        setReminderNotificationsEnabled(profile.reminderNotificationsEnabled);
        Alert.alert(
          t("settings.notificationsTitle"),
          t("reminders.notificationError"),
        );
      },
    });
  };

  return (
    <Card
      title={t("settings.notificationsTitle")}
      style={{ marginVertical: 12 }}
    >
      <SwitchToggle
        label={t("settings.reminderNotifications")}
        value={reminderNotificationsEnabled}
        onValueChange={updateReminderNotifications}
      />
      <SwitchToggle
        label={t("settings.maintenanceNotificationToggle")}
        value={enabled}
        onValueChange={(nextEnabled) =>
          updateSettings(nextEnabled, intervalDays, nextEnabled)
        }
      />
      <SelectPicker
        label={t("settings.maintenanceNotificationInterval")}
        value={String(intervalDays)}
        options={Array.from({ length: 9 }, (_, index) => {
          const days = index + 2;
          return {
            value: String(days),
            label: t("settings.maintenanceNotificationEvery").replace(
              "{days}",
              String(days),
            ),
          };
        })}
        onValueChange={(value) => updateSettings(enabled, Number(value), false)}
      />
    </Card>
  );
}
