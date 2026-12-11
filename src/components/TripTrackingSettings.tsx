import { useEffect, useState } from "react";
import { Alert, StyleSheet } from "react-native";
import { Card } from "@/components/Card";
import { SelectPicker } from "@/components/SelectPicker";
import { Text } from "@/components/Text";
import {
  DEFAULT_TRIP_SAMPLING_INTERVAL_SECONDS,
  Theme,
  TRIP_SAMPLING_INTERVAL_OPTIONS,
} from "@/constants";
import { useTranslation } from "@/languages/useTranslation";
import {
  useGetProfile,
  useSaveTripSamplingInterval,
} from "@/repositories/profile-repository";

export function TripTrackingSettings() {
  const { t } = useTranslation();
  const { data: profile } = useGetProfile();
  const saveSamplingInterval = useSaveTripSamplingInterval();
  const [samplingInterval, setSamplingInterval] = useState(
    DEFAULT_TRIP_SAMPLING_INTERVAL_SECONDS,
  );

  useEffect(() => {
    if (!profile) return;
    setSamplingInterval(profile.tripSamplingIntervalSeconds);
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
  },
});
