import { router, useFocusEffect, useNavigation } from "expo-router";
import { useAudioPlayer, useAudioPlayerStatus } from "expo-audio";
import { activateKeepAwakeAsync, deactivateKeepAwake } from "expo-keep-awake";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  ClockIcon,
  GaugeIcon,
  MaximizeIcon,
  MapPinIcon,
  MinusIcon,
  PlusIcon,
  SquareIcon,
  TriangleAlertIcon,
  MinimizeIcon,
  Volume2Icon,
  VolumeXIcon,
  PowerIcon,
  PowerOffIcon,
} from "lucide-react-native";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Platform,
  useWindowDimensions,
  View,
} from "react-native";
import { Button } from "@/components/Button";
import { FloatButton } from "@/components/FloatButton";
import { SegmentedButtons } from "@/components/SegmentedButtons";
import { SpeedGauge } from "@/components/SpeedGauge";
import { Text } from "@/components/Text";
import { GlobalStyles, Theme } from "@/constants";
import { useTripsSession } from "@/hooks/useTripsSession";
import { useTripFullscreen } from "@/hooks/useTabBarFullscreen";
import { useTranslation } from "@/languages/useTranslation";
import { useActiveVehicle } from "@/repositories/active-vehicle";
import { useGetProfile } from "@/repositories/profile-repository";
import {
  adjustCruiseSpeed,
  CRUISE_SPEED_OPTIONS_KMH,
  DEFAULT_CRUISE_SPEED_KMH,
  exceedsCruiseSpeed,
} from "@/utils/cruise-control";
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

const CRUISE_ALERT_INTERVAL_MS = 1000;
const ACTIVE_TRIP_KEEP_AWAKE_TAG = "active-trip-screen";

export default function ActiveTripScreen() {
  const { t, isRTL, distanceUnit } = useTranslation();
  const navigation = useNavigation();
  const session = useTripsSession();
  const { data: profile } = useGetProfile();
  const { isFullscreen, setIsFullscreen } = useTripFullscreen();
  const { width, height } = useWindowDimensions();
  const { data: vehicle } = useActiveVehicle();
  const hasNavigatedToDetails = useRef(false);
  const useMiles = isMilesDistanceUnit(vehicle?.distanceUnit);
  const speedUnit = speedUnitLabel(useMiles);
  const activeTrip = session.activeTrip;
  const isLandscape = width > height && width >= 600;
  const [cruiseSpeedKmh, setCruiseSpeedKmh] = useState(
    DEFAULT_CRUISE_SPEED_KMH,
  );
  const [isCruiseControlEnabled, setIsCruiseControlEnabled] = useState(true);
  const [isCruiseAlertMuted, setIsCruiseAlertMuted] = useState(false);
  const cruiseAlertPlayer = useAudioPlayer(
    require("@/assets/cruise-alert.wav"),
  );
  const cruiseAlertStatus = useAudioPlayerStatus(cruiseAlertPlayer);
  const instantaneousSpeedKmh =
    session.currentSpeedMps === null
      ? null
      : mpsToDisplaySpeed(session.currentSpeedMps, false);
  const isOverSpeed =
    isCruiseControlEnabled &&
    activeTrip !== null &&
    exceedsCruiseSpeed(instantaneousSpeedKmh, cruiseSpeedKmh);
  const shouldKeepScreenAwake =
    Platform.OS === "android" &&
    session.isHydrated &&
    activeTrip !== null &&
    profile?.keepScreenAwakeDuringTrip === true;

  const toggleFullscreen = useCallback(() => {
    setIsFullscreen((current) => !current);
  }, [setIsFullscreen]);

  useFocusEffect(
    useCallback(() => {
      if (!shouldKeepScreenAwake) return;

      let isFocused = true;
      let isActivated = false;
      const releaseKeepAwake = () => {
        void deactivateKeepAwake(ACTIVE_TRIP_KEEP_AWAKE_TAG).catch(
          (error: unknown) => {
            console.error(
              "Could not release active trip screen wake lock",
              error,
            );
          },
        );
      };

      void activateKeepAwakeAsync(ACTIVE_TRIP_KEEP_AWAKE_TAG)
        .then(() => {
          isActivated = true;
          if (!isFocused) {
            releaseKeepAwake();
          }
        })
        .catch((error: unknown) => {
          console.error("Could not keep screen awake during trip", error);
        });

      return () => {
        isFocused = false;
        if (isActivated) releaseKeepAwake();
      };
    }, [shouldKeepScreenAwake]),
  );

  useEffect(() => {
    if (!isOverSpeed || isCruiseAlertMuted || !cruiseAlertStatus.isLoaded) {
      if (!isOverSpeed || isCruiseAlertMuted) {
        cruiseAlertPlayer.pause();
      }
      return;
    }

    let isActive = true;
    let timeout: ReturnType<typeof setTimeout> | null = null;
    const playAlert = async () => {
      try {
        await cruiseAlertPlayer.seekTo(0);
        if (!isActive) return;
        cruiseAlertPlayer.play();
      } catch (error: unknown) {
        console.error("Could not play cruise speed alert", error);
        return;
      }

      if (isActive) {
        timeout = setTimeout(() => {
          void playAlert();
        }, CRUISE_ALERT_INTERVAL_MS);
      }
    };

    void playAlert();
    return () => {
      isActive = false;
      if (timeout !== null) clearTimeout(timeout);
      cruiseAlertPlayer.pause();
    };
  }, [
    isOverSpeed,
    isCruiseAlertMuted,
    cruiseAlertPlayer,
    cruiseAlertStatus.isLoaded,
  ]);

  useLayoutEffect(() => {
    navigation.setOptions({
      headerShown: !isFullscreen,
      title: t("trips.tripInProgress"),
      headerLargeTitle: false,
      headerTitleAlign: "center",
      headerLeft: () =>
        isRTL ? (
          <IconButton
            label={isLandscape ? t("trips.enterFullscreen") : ""}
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
            label={isLandscape ? t("trips.enterFullscreen") : ""}
            icon={<MaximizeIcon />}
            onPress={toggleFullscreen}
          />
        ),
    });
  }, [navigation, t, isRTL, isFullscreen, toggleFullscreen, isLandscape]);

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
      color: Theme.darkCyan,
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
          <View style={styles.speedReadout}>
            <SpeedGauge
              value={speedValue}
              unit={speedUnit}
              progress={gaugeProgress}
              active={speedMps !== null}
              alerting={isOverSpeed}
              accessibilityLabel={`${t("trips.gpsSpeed")}: ${speedValue} ${speedUnit}`}
            />
          </View>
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
          <View style={styles.cruiseCard}>
            <Text style={styles.cruiseTitle}>{t("trips.cruiseSpeed")}</Text>
            <View style={styles.cruiseAdjustment}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t("trips.decreaseCruiseSpeed")}
                onPress={() =>
                  setCruiseSpeedKmh((speed) => adjustCruiseSpeed(speed, -1))
                }
                style={({ pressed }) => [
                  styles.cruiseAdjustButton,
                  pressed && styles.cruiseAdjustButtonPressed,
                ]}
              >
                <MinusIcon size={20} />
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t("trips.increaseCruiseSpeed")}
                onPress={() =>
                  setCruiseSpeedKmh((speed) => adjustCruiseSpeed(speed, 1))
                }
                style={({ pressed }) => [
                  styles.cruiseAdjustButton,
                  pressed && styles.cruiseAdjustButtonPressed,
                ]}
              >
                <PlusIcon size={20} />
              </Pressable>

              <View style={styles.cruiseValue}>
                <Text style={styles.cruiseValueNumber}>
                  {formatTripNumber(cruiseSpeedKmh, isRTL)}
                </Text>
                <Text style={styles.cruiseValueUnit}>km/h</Text>
              </View>

              <View style={styles.cruiseAlertControls}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t(
                    isCruiseAlertMuted
                      ? "trips.unmuteCruiseAlarm"
                      : "trips.muteCruiseAlarm",
                  )}
                  accessibilityState={{ checked: isCruiseAlertMuted }}
                  onPress={() => setIsCruiseAlertMuted((muted) => !muted)}
                  style={({ pressed }) => [
                    styles.cruiseAdjustButton,
                    {
                      backgroundColor: !isCruiseAlertMuted
                        ? Theme.success + 20
                        : Theme.surface,
                    },
                    {
                      borderColor: !isCruiseAlertMuted
                        ? Theme.success
                        : Theme.border,
                    },
                    pressed && styles.cruiseAdjustButtonPressed,
                  ]}
                >
                  {isCruiseAlertMuted ? (
                    <VolumeXIcon size={20} />
                  ) : (
                    <Volume2Icon size={20} color={Theme.success} />
                  )}
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t(
                    isCruiseControlEnabled
                      ? "trips.turnCruiseControlOff"
                      : "trips.turnCruiseControlOn",
                  )}
                  accessibilityState={{ checked: isCruiseControlEnabled }}
                  onPress={() =>
                    setIsCruiseControlEnabled((enabled) => !enabled)
                  }
                  style={({ pressed }) => [
                    styles.cruiseAdjustButton,
                    {
                      backgroundColor: isCruiseControlEnabled
                        ? Theme.success + 20
                        : Theme.surface,
                    },
                    {
                      borderColor: isCruiseControlEnabled
                        ? Theme.success
                        : Theme.border,
                    },
                    pressed && styles.cruiseAdjustButtonPressed,
                  ]}
                >
                  {isCruiseControlEnabled ? (
                    <PowerIcon size={20} color={Theme.success} />
                  ) : (
                    <PowerOffIcon size={20} color={Theme.text} />
                  )}
                </Pressable>
              </View>
            </View>
            <SegmentedButtons
              buttons={CRUISE_SPEED_OPTIONS_KMH.map((speed) => ({
                label: formatTripNumber(speed, isRTL),
                value: String(speed),
              }))}
              value={String(cruiseSpeedKmh)}
              size="small"
              containerStyle={styles.cruiseQuickOptions}
              onValueChange={(value) => {
                const selectedSpeed = CRUISE_SPEED_OPTIONS_KMH.find(
                  (speed) => String(speed) === value,
                );
                if (selectedSpeed !== undefined) {
                  setCruiseSpeedKmh(selectedSpeed);
                }
              }}
            />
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
          icon={MinimizeIcon}
          color={Theme.primary}
          placement={
            isLandscape
              ? isRTL
                ? "topLeft"
                : "topRight"
              : isRTL
                ? "bottomRight"
                : "bottomLeft"
          }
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
  speedReadout: {
    alignItems: "center",
    borderRadius: 18,
    overflow: "hidden",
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
  cruiseCard: {
    backgroundColor: Theme.surface,
    borderRadius: 16,
    padding: 12,
    marginBottom: 10,
  },
  cruiseTitle: {
    fontSize: 13,
    fontWeight: "600",
    color: Theme.textSecondary,
    textAlign: "center",
  },
  cruiseAdjustment: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginVertical: 8,
  },
  cruiseAlertControls: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  cruiseAdjustButton: {
    width: 50,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Theme.border,
    backgroundColor: Theme.background,
    alignItems: "center",
    justifyContent: "center",
  },
  cruiseAdjustButtonPressed: {
    opacity: 0.7,
  },
  cruiseValue: {
    minWidth: 96,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "baseline",
    gap: 6,
  },
  cruiseValueNumber: {
    fontSize: 24,
    fontWeight: "700",
    color: Theme.text,
  },
  cruiseValueUnit: {
    fontSize: 14,
    fontWeight: "600",
    color: Theme.textSecondary,
  },
  cruiseQuickOptions: {
    marginBottom: 0,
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
    marginTop: 12,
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
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "flex-start",
  },
  metricCard: {
    backgroundColor: Theme.surface,
    borderRadius: 16,
    padding: 12,
    flex: 1,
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
