import { router, useNavigation } from "expo-router";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckIcon,
  ClockIcon,
  GaugeIcon,
  MapPinIcon,
  SquareIcon,
  TriangleAlertIcon,
} from "lucide-react-native";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, View } from "react-native";
import { Button } from "@/components/Button";
import { FloatButton } from "@/components/FloatButton";
import { TripOdometerModal } from "@/components/forms/TripOdometerModal";
import { SpeedGauge } from "@/components/SpeedGauge";
import { Text } from "@/components/Text";
import { GlobalStyles, Theme } from "@/constants";
import { useDrivingSession } from "@/hooks/useDrivingSession";
import { useTranslation } from "@/languages/useTranslation";
import { useActiveVehicle } from "@/repositories/active-vehicle";
import {
  formatTripDateTime,
  formatTripDistance,
  formatTripDuration,
  formatTripNumber,
  formatTripSpeed,
  isMilesDistanceUnit,
  mpsToDisplaySpeed,
  speedUnitLabel,
} from "@/utils/trip-format";
import { IconButton } from "@/components/IconButton";

export default function ActiveTripScreen() {
  const { t, isRTL, distanceUnit } = useTranslation();
  const navigation = useNavigation();
  const session = useDrivingSession();
  const { data: vehicle } = useActiveVehicle();
  const [finishVisible, setFinishVisible] = useState(false);
  const hasNavigatedToDetails = useRef(false);
  const useMiles = isMilesDistanceUnit(vehicle?.distanceUnit);
  const speedUnit = speedUnitLabel(useMiles);
  const activeTrip = session.activeTrip;

  useLayoutEffect(() => {
    navigation.setOptions({
      title: t("driving.tripInProgress"),
      headerLargeTitle: false,
      headerTitleAlign: "center",
      headerLeft: () =>
        isRTL ? (
          <></>
        ) : (
          <IconButton icon={<ArrowLeftIcon />} onPress={() => router.back()} />
        ),
      headerRight: () =>
        isRTL ? (
          <IconButton icon={<ArrowRightIcon />} onPress={() => router.back()} />
        ) : (
          <></>
        ),
    });
  }, [navigation, t, isRTL]);

  useEffect(() => {
    if (
      session.isHydrated &&
      !activeTrip &&
      !session.isEnding &&
      !hasNavigatedToDetails.current
    ) {
      router.replace("/driving");
    }
  }, [activeTrip, session.isEnding, session.isHydrated]);

  const handleFinish = async (finalOdometer: number) => {
    if (hasNavigatedToDetails.current) return;
    hasNavigatedToDetails.current = true;
    const trip = await session.end(finalOdometer);
    if (!trip) {
      hasNavigatedToDetails.current = false;
      return;
    }

    setFinishVisible(false);
    router.replace({
      pathname: "/driving/[id]",
      params: { id: String(trip.id) },
    });
  };

  if (!session.isHydrated || !activeTrip) {
    return (
      <View style={[styles.centered, isRTL && GlobalStyles.rtl]}>
        <ActivityIndicator size="large" color={Theme.primary} />
      </View>
    );
  }

  const speedMps = session.currentSpeedMps;
  const displaySpeed =
    speedMps === null ? null : mpsToDisplaySpeed(speedMps, useMiles);
  const speedValue =
    displaySpeed === null ? "--" : formatTripNumber(displaySpeed, isRTL, 0);
  const gaugeProgress =
    displaySpeed === null ? 0 : displaySpeed / (useMiles ? 120 : 180);
  const statusTone =
    session.gpsStatus === "denied" ||
    session.gpsStatus === "services-disabled" ||
    session.gpsStatus === "error"
      ? Theme.danger
      : speedMps === null
        ? Theme.warning
        : Theme.success;
  const statusLabel =
    session.gpsStatus === "denied"
      ? t("driving.permissionTitle")
      : session.gpsStatus === "services-disabled"
        ? t("driving.servicesDisabledTitle")
        : session.gpsStatus === "error"
          ? t("driving.gpsError")
          : speedMps === null
            ? t("driving.waitingForGps")
            : t("driving.tracking");
  const elapsedDistance = session.metrics?.distanceMeters ?? 0;
  const metrics = [
    {
      key: "distance",
      label: t("driving.distance"),
      value: `${formatTripDistance(elapsedDistance, isRTL, useMiles)} ${distanceUnit}`,
      icon: MapPinIcon,
      color: Theme.primary,
    },
    {
      key: "duration",
      label: t("driving.duration"),
      value: formatTripDuration(session.elapsedSeconds, isRTL),
      icon: ClockIcon,
      color: Theme.purple,
    },
    {
      key: "maxSpeed",
      label: t("driving.maxSpeed"),
      value: `${formatTripSpeed(session.metrics?.maxSpeedMps ?? 0, isRTL, useMiles, 1)} ${speedUnit}`,
      icon: GaugeIcon,
      color: Theme.orange,
    },
  ];

  return (
    <View style={[styles.wrapper, isRTL && GlobalStyles.rtl]}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.speedCard}>
          <View style={styles.speedHeader}>
            <Text style={styles.speedTitle}>{t("driving.gpsSpeed")}</Text>
            <View
              style={[
                styles.statusPill,
                { backgroundColor: `${statusTone}18` },
              ]}
            >
              <View
                style={[styles.statusDot, { backgroundColor: statusTone }]}
              />
              <Text style={[styles.statusText, { color: statusTone }]}>
                {statusLabel}
              </Text>
            </View>
          </View>
          <SpeedGauge
            value={speedValue}
            unit={speedUnit}
            progress={gaugeProgress}
            active={speedMps !== null}
            accessibilityLabel={`${t("driving.gpsSpeed")}: ${speedValue} ${speedUnit}`}
          />
          <View style={styles.speedFooter}>
            <Text style={styles.accuracyText}>
              {t("driving.accuracy")}:{" "}
              {session.currentAccuracyMeters !== null
                ? `±${formatTripNumber(session.currentAccuracyMeters, isRTL, 0)} ${t("driving.meters")}`
                : "--"}
            </Text>
            <Text style={styles.samplingText}>
              {t("driving.samplingEvery").replace(
                "{seconds}",
                formatTripNumber(session.samplingSeconds, isRTL),
              )}
            </Text>
          </View>
        </View>

        <View style={styles.tripHeader}>
          <View style={styles.activeDot} />
          <Text style={styles.tripTitle}>{t("driving.tripInProgress")}</Text>
          <Text style={styles.tripDate}>
            {formatTripDateTime(activeTrip.startedAt, isRTL)}
          </Text>
        </View>

        <View style={styles.metricsGrid}>
          {metrics.map((item) => {
            const Icon = item.icon;
            return (
              <View key={item.key} style={styles.metricCard}>
                <View
                  style={[
                    styles.metricIcon,
                    { backgroundColor: `${item.color}15` },
                  ]}
                >
                  <Icon size={18} color={item.color} />
                </View>
                <Text style={styles.metricLabel}>{item.label}</Text>
                <Text style={styles.metricValue}>{item.value}</Text>
              </View>
            );
          })}
        </View>

        {session.gpsStatus === "denied" ||
        session.gpsStatus === "services-disabled" ||
        session.gpsStatus === "error" ? (
          <View style={styles.alertCard}>
            <TriangleAlertIcon size={22} color={Theme.danger} />
            <View style={styles.alertContent}>
              <Text style={styles.alertText}>
                {session.gpsStatus === "denied"
                  ? t("driving.permissionDenied")
                  : session.gpsStatus === "services-disabled"
                    ? t("driving.servicesDisabled")
                    : t("driving.gpsError")}
              </Text>
              <View style={styles.alertActions}>
                {session.gpsStatus === "denied" && (
                  <Button
                    title={t("driving.openSettings")}
                    variant="subtle"
                    color="red"
                    onPress={session.openSettings}
                    style={styles.alertButton}
                  />
                )}
                <Button
                  title={t("driving.retry")}
                  variant="subtle"
                  color="blue"
                  onPress={session.retryGps}
                  style={styles.alertButton}
                />
              </View>
            </View>
          </View>
        ) : null}
      </ScrollView>

      <FloatButton
        icon={SquareIcon}
        text={t("driving.endTrip")}
        color={Theme.danger}
        placement={isRTL ? "left" : "right"}
        onPress={() => {
          setFinishVisible(true);
        }}
      />

      <TripOdometerModal
        visible={finishVisible}
        title={t("driving.finalOdometer")}
        description={t("driving.finishOdometerDescription")}
        label={`${t("driving.finalOdometer")} (${distanceUnit})`}
        value={activeTrip.startOdometer ?? 0}
        minimum={activeTrip.startOdometer ?? 0}
        confirmText={t("driving.endTrip")}
        loading={session.isEnding}
        onConfirm={(finalOdometer) => void handleFinish(finalOdometer)}
        onCancel={() => setFinishVisible(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    backgroundColor: Theme.background,
  },
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Theme.background,
  },
  content: {
    flexGrow: 1,
    padding: 16,
    paddingBottom: 92,
  },
  speedCard: {
    backgroundColor: Theme.surface,
    borderRadius: 20,
    paddingTop: 16,
    paddingHorizontal: 16,
    paddingBottom: 12,
    marginBottom: 16,
  },
  speedHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  speedTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: Theme.textSecondary,
  },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  statusText: {
    fontSize: 11,
    fontWeight: "600",
  },
  speedFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  accuracyText: {
    fontSize: 12,
    color: Theme.textMuted,
  },
  samplingText: {
    fontSize: 12,
    color: Theme.textSecondary,
  },
  tripHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 12,
  },
  activeDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Theme.success,
  },
  tripTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: Theme.success,
  },
  tripDate: {
    fontSize: 12,
    color: Theme.textMuted,
  },
  metricsGrid: {
    gap: 10,
  },
  metricCard: {
    backgroundColor: Theme.surface,
    borderRadius: 16,
    padding: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  metricIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  metricLabel: {
    flex: 1,
    fontSize: 12,
    color: Theme.textSecondary,
  },
  metricValue: {
    fontSize: 14,
    fontWeight: "600",
    color: Theme.text,
  },
  alertCard: {
    flexDirection: "row",
    gap: 10,
    backgroundColor: Theme.surface,
    borderRadius: 16,
    padding: 14,
    marginTop: 16,
  },
  alertContent: {
    flex: 1,
  },
  alertText: {
    fontSize: 12,
    lineHeight: 18,
    color: Theme.textSecondary,
  },
  alertActions: {
    flexDirection: "row",
    gap: 8,
    marginTop: 8,
  },
  alertButton: {
    flex: 1,
  },
});
