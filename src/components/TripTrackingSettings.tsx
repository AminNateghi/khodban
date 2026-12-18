import { useEffect, useState } from "react";
import { Alert, Platform, StyleSheet } from "react-native";
import { Card } from "@/components/Card";
import { SelectPicker } from "@/components/SelectPicker";
import { SwitchToggle } from "@/components/SwitchToggle";
import { Text } from "@/components/Text";
import {
  DEFAULT_TRIP_SAMPLING_INTERVAL_SECONDS,
  Theme,
  TRIP_SAMPLING_INTERVAL_OPTIONS,
} from "@/constants";
import { useTranslation } from "@/languages/useTranslation";
import {
  useGetProfile,
  useSaveKeepScreenAwakeDuringTrip,
  useSaveTripSamplingInterval,
} from "@/repositories/profile-repository";

export function TripTrackingSettings() {
  const { t } = useTranslation();
  const { data: profile } = useGetProfile();
  const saveSamplingInterval = useSaveTripSamplingInterval();
  const saveKeepScreenAwake = useSaveKeepScreenAwakeDuringTrip();
  const [samplingInterval, setSamplingInterval] = useState(
    DEFAULT_TRIP_SAMPLING_INTERVAL_SECONDS,
  );
  const [keepScreenAwakeDuringTrip, setKeepScreenAwakeDuringTrip] =
    useState(true);

  useEffect(() => {
    if (!profile) return;
    setSamplingInterval(profile.tripSamplingIntervalSeconds);
    setKeepScreenAwakeDuringTrip(profile.keepScreenAwakeDuringTrip);
  }, [profile]);

  if (!profile) return null;

  const updateSamplingInterval = (value: string) => {
    const seconds = Number(value);
    const previousInterval = samplingInterval;
    setSamplingInterval(seconds);
    saveSamplingInterval.mutate(seconds, {
      onError: () => {
        setSamplingInterval(previousInterval);
        Alert.alert(
          t("settings.tripTrackingTitle"),
          t("settings.samplingIntervalError"),
        );
      },
    });
  };

  const updateKeepScreenAwake = (enabled: boolean) => {
    if (saveKeepScreenAwake.isPending) return;

    const previousSetting = keepScreenAwakeDuringTrip;
    setKeepScreenAwakeDuringTrip(enabled);
    saveKeepScreenAwake.mutate(enabled, {
      onError: () => {
        setKeepScreenAwakeDuringTrip(previousSetting);
        Alert.alert(
          t("settings.tripTrackingTitle"),
          t("settings.keepScreenAwakeSaveError"),
        );
      },
    });
  };

  return (
    <Card title={t("settings.tripTrackingTitle")} style={styles.card}>
      <Text style={styles.description}>
        {t("settings.samplingIntervalDescription")}
      </Text>
      <SelectPicker
        label={t("settings.samplingInterval")}
        value={String(samplingInterval)}
        options={TRIP_SAMPLING_INTERVAL_OPTIONS.map((seconds) => ({
          value: String(seconds),
          label: t("settings.samplingIntervalSeconds").replace(
            "{seconds}",
            String(seconds),
          ),
        }))}
        onValueChange={updateSamplingInterval}
      />
      <Text style={styles.note}>{t("settings.samplingIntervalNote")}</Text>
      {Platform.OS === "android" && (
        <SwitchToggle
          label={t("settings.keepScreenAwakeDuringTrip")}
          description={t("settings.keepScreenAwakeDuringTripDescription")}
          value={keepScreenAwakeDuringTrip}
          onValueChange={updateKeepScreenAwake}
        />
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: 16,
  },
  description: {
    fontSize: 13,
    color: Theme.textSecondary,
    lineHeight: 20,
    marginBottom: 12,
  },
  note: {
    fontSize: 12,
    color: Theme.textMuted,
    lineHeight: 18,
    marginBottom: 18,
  },
});
