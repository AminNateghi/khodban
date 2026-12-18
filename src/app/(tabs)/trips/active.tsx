import { router, useNavigation } from "expo-router";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  ClockIcon,
  GaugeIcon,
  MaximizeIcon,
  MapPinIcon,
  SquareIcon,
  TriangleAlertIcon,
} from "lucide-react-native";
import { useCallback, useEffect, useLayoutEffect, useRef } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from "react-native";
import { Button } from "@/components/Button";
import { FloatButton } from "@/components/FloatButton";
import { SpeedGauge } from "@/components/SpeedGauge";
import { Text } from "@/components/Text";
import { GlobalStyles, Theme } from "@/constants";
import { useTripsSession } from "@/hooks/useTripsSession";
import { useTripFullscreen } from "@/hooks/useTabBarFullscreen";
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
  const session = useTripsSession();
  const { isFullscreen, setIsFullscreen } = useTripFullscreen();
  const { width, height } = useWindowDimensions();
  const { data: vehicle } = useActiveVehicle();
  const hasNavigatedToDetails = useRef(false);
  const useMiles = isMilesDistanceUnit(vehicle?.distanceUnit);
  const speedUnit = speedUnitLabel(useMiles);
  const activeTrip = session.activeTrip;
  const isLandscape = width > height && width >= 600;

  const toggleFullscreen = useCallback(() => {
    setIsFullscreen((current) => !current);
  }, [setIsFullscreen]);

  useLayoutEffect(() => {
    navigation.setOptions({
      headerShown: !isFullscreen,
      title: t("trips.tripInProgress"),
      headerLargeTitle: false,
      headerTitleAlign: "center",
      headerLeft: () =>
        isRTL ? (
          <IconButton
            label={t("trips.enterFullscreen")}
            icon={<MaximizeIcon />}
            onPress={toggleFullscreen}
          />
        ) : (
          <IconButton icon={<ArrowLeftIcon />} onPress={() => router.back()} />
        ),
      headerRight: () =>
        isRTL ? (
          <IconButton icon={<ArrowRightIcon />} onPress={() => router.back()} />
        ) : (
          <IconButton
            label={t("trips.enterFullscreen")}
            icon={<MaximizeIcon />}
            onPress={toggleFullscreen}
          />
        ),
    });
  }, [navigation, t, isRTL, isFullscreen, toggleFullscreen]);

  useEffect(
    () => () => {
      setIsFullscreen(false);
    },
    [setIsFullscreen],
  );

  useEffect(() => {
    if (
      session.isHydrated &&
      !activeTrip &&
      !session.isEnding &&
      !hasNavigatedToDetails.current
    ) {
      router.replace("/trips");
    }
  }, [activeTrip, session.isEnding, session.isHydrated]);

  const handleFinish = async () => {
    if (hasNavigatedToDetails.current) return;
    hasNavigatedToDetails.current = true;
    const trip = await session.end();
    if (!trip) {
      hasNavigatedToDetails.current = false;
      return;
    }

    router.replace({
      pathname: "/trips/[id]",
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
      ? t("trips.permissionTitle")
      : session.gpsStatus === "services-disabled"
        ? t("trips.servicesDisabledTitle")
        : session.gpsStatus === "error"
          ? t("trips.gpsError")
          : speedMps === null
            ? t("trips.waitingForGps")
            : t("trips.tracking");
  const elapsedDistance = session.metrics?.distanceMeters ?? 0;
  const metrics = [
    {
      key: "distance",
      label: t("trips.distance"),
      value: `${formatTripDistance(elapsedDistance, isRTL, useMiles)} ${distanceUnit}`,
      icon: MapPinIcon,
      color: Theme.primary,
    },
    {
      key: "duration",
      label: t("trips.duration"),
      value: formatTripDuration(session.elapsedSeconds, isRTL),
      icon: ClockIcon,
      color: Theme.purple,
    },
    {
      key: "maxSpeed",
      label: t("trips.maxSpeed"),
      value: `${formatTripSpeed(session.metrics?.maxSpeedMps ?? 0, isRTL, useMiles, 1)} ${speedUnit}`,
      icon: GaugeIcon,
      color: Theme.orange,
    },
  ];

  return (
    <View style={[styles.wrapper, isRTL && GlobalStyles.rtl]}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          isLandscape && styles.landscapeContent,
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View
          style={[styles.speedCard, isLandscape && styles.landscapeSpeedCard]}
        >
          <View style={styles.speedHeader}>
            <Text style={styles.speedTitle}>{t("trips.gpsSpeed")}</Text>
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
            accessibilityLabel={`${t("trips.gpsSpeed")}: ${speedValue} ${speedUnit}`}
          />
          <View style={styles.speedFooter}>
            <Text style={styles.accuracyText}>
              {t("trips.accuracy")}:{" "}
              {session.currentAccuracyMeters !== null
                ? `±${formatTripNumber(session.currentAccuracyMeters, isRTL, 0)} ${t("trips.meters")}`
                : "--"}
            </Text>
            <Text style={styles.samplingText}>
              {t("trips.samplingEvery").replace(
                "{seconds}",
                formatTripNumber(session.samplingSeconds, isRTL),
              )}
            </Text>
          </View>
        </View>

        <View style={isLandscape ? styles.landscapeInfoColumn : undefined}>
          <View
            style={[
              styles.tripHeader,
              isLandscape && styles.landscapeTripHeader,
            ]}
          >
            <View style={styles.activeDot} />
            <Text style={styles.tripTitle}>{t("trips.tripInProgress")}</Text>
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
                    ? t("trips.permissionDenied")
                    : session.gpsStatus === "services-disabled"
                      ? t("trips.servicesDisabled")
                      : t("trips.gpsError")}
                </Text>
                <View style={styles.alertActions}>
                  {session.gpsStatus === "denied" && (
                    <Button
                      title={t("trips.openSettings")}
                      variant="subtle"
                      color="red"
                      onPress={session.openSettings}
                      style={styles.alertButton}
                    />
                  )}
                  <Button
                    title={t("trips.retry")}
                    variant="subtle"
                    color="blue"
                    onPress={session.retryGps}
                    style={styles.alertButton}
                  />
                </View>
              </View>
            </View>
          ) : null}
        </View>
      </ScrollView>

      <FloatButton
        icon={SquareIcon}
        text={t("trips.endTrip")}
        color={Theme.danger}
        placement={isRTL ? "bottomLeft" : "bottomRight"}
        onPress={() => void handleFinish()}
      />
      {isFullscreen && (
        <FloatButton
          icon={MaximizeIcon}
          color={Theme.primary}
          placement={isRTL ? "topLeft" : "topRight"}
          onPress={toggleFullscreen}
        />
      )}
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
  landscapeContent: {
    flexDirection: "row",
    alignItems: "stretch",
    gap: 14,
    paddingBottom: 16,
  },
  speedCard: {
    backgroundColor: Theme.surface,
    borderRadius: 20,
    paddingTop: 16,
    paddingHorizontal: 16,
    paddingBottom: 12,
    marginBottom: 16,
  },
  landscapeSpeedCard: {
    flex: 1,
    justifyContent: "space-between",
    marginBottom: 0,
  },
  landscapeInfoColumn: {
    flex: 1,
    justifyContent: "center",
    gap: 10,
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
  landscapeTripHeader: {
    flexWrap: "wrap",
    marginBottom: 0,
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
