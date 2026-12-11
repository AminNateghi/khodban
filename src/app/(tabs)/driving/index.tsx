import {
  BatteryWarningIcon,
  ClockIcon,
  GaugeIcon,
  MapPinIcon,
  PowerIcon,
  Share2Icon,
  TrendingUpIcon,
  TriangleAlertIcon,
} from "lucide-react-native";
import { useNavigation } from "expo-router";
import { useEffect, useLayoutEffect, useRef } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  type ScrollViewInstance,
  StyleSheet,
  View,
} from "react-native";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { SpeedGauge } from "@/components/SpeedGauge";
import { Text } from "@/components/Text";
import { GlobalStyles, Theme } from "@/constants";
import { useDrivingSession } from "@/hooks/useDrivingSession";
import { useTranslation } from "@/languages/useTranslation";
import { useActiveVehicle } from "@/repositories/active-vehicle";
import { useTrips } from "@/repositories/trip-repository";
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
import { convertEnglishNumberToPersian } from "@/utils/number-format";

export default function DrivingScreen() {
  const { t, isRTL, distanceUnit } = useTranslation();
  const navigation = useNavigation();
  const session = useDrivingSession();
  const { data: trips } = useTrips();
  const { data: activeVehicle } = useActiveVehicle();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const useMiles = isMilesDistanceUnit(activeVehicle?.distanceUnit);
  const speedUnit = speedUnitLabel(useMiles);
  const maxGaugeSpeed = useMiles ? 120 : 180;

  useEffect(() => {
    if (!session.lastCompletedTrip) return;
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  }, [session.lastCompletedTrip]);

  useLayoutEffect(() => {
    navigation.setOptions({
      title: t("menus.driving"),
      headerLargeTitle: true,
      headerTitleAlign: "center",
      headerLeft: () => <></>,
      headerRight: () => <></>,
    });
  }, [navigation, t]);

  const activeTrip = session.activeTrip;
  const metrics = session.metrics;
  const summary = session.lastCompletedTrip;
  const speedMps = session.currentSpeedMps;
  const displaySpeed =
    speedMps !== null ? mpsToDisplaySpeed(speedMps, useMiles) : null;
  const gaugeProgress =
    displaySpeed !== null ? displaySpeed / maxGaugeSpeed : 0;
  const speedValue =
    displaySpeed !== null ? formatTripNumber(displaySpeed, isRTL, 0) : "--";
  const accuracyValue =
    session.currentAccuracyMeters !== null
      ? formatTripNumber(session.currentAccuracyMeters, isRTL, 0)
      : "--";

  const statusTone =
    !activeTrip &&
    (session.gpsStatus === "denied" ||
      session.gpsStatus === "services-disabled" ||
      session.gpsStatus === "error")
      ? Theme.danger
      : speedMps !== null
        ? Theme.success
        : Theme.warning;

  let statusLabel = t("driving.waitingForGps");
  if (!session.isHydrated) {
    statusLabel = t("common.loading");
  } else if (activeTrip) {
    statusLabel =
      speedMps !== null ? t("driving.tracking") : t("driving.waitingForGps");
  } else if (session.gpsStatus === "ready") {
    statusLabel = t("driving.live");
  } else if (session.gpsStatus === "denied") {
    statusLabel = t("driving.permissionTitle");
  } else if (session.gpsStatus === "services-disabled") {
    statusLabel = t("driving.servicesDisabledTitle");
  } else if (session.gpsStatus === "error") {
    statusLabel = t("driving.gpsError");
  }

  const liveDistance = metrics?.distanceMeters ?? 0;
  const liveAverageSpeedMps =
    session.elapsedSeconds > 0
      ? liveDistance / session.elapsedSeconds
      : (metrics?.averageSpeedMps ?? 0);

  const liveMetrics = [
    {
      key: "distance",
      label: t("driving.distance"),
      value: formatTripDistance(liveDistance, isRTL, useMiles),
      unit: distanceUnit,
      icon: MapPinIcon,
      color: Theme.primary,
    },
    {
      key: "duration",
      label: t("driving.duration"),
      value: formatTripDuration(session.elapsedSeconds, isRTL),
      unit: "",
      icon: ClockIcon,
      color: Theme.purple,
    },
    {
      key: "averageSpeed",
      label: t("driving.averageSpeed"),
      value: formatTripSpeed(liveAverageSpeedMps, isRTL, useMiles, 1),
      unit: speedUnit,
      icon: TrendingUpIcon,
      color: Theme.success,
    },
    {
      key: "maxSpeed",
      label: t("driving.maxSpeed"),
      value: formatTripSpeed(metrics?.maxSpeedMps ?? 0, isRTL, useMiles, 1),
      unit: speedUnit,
      icon: GaugeIcon,
      color: Theme.orange,
    },
    {
      key: "movingTime",
      label: t("driving.movingTime"),
      value: formatTripDuration(metrics?.movingSeconds ?? 0, isRTL),
      unit: "",
      icon: ClockIcon,
      color: Theme.blue,
    },
    {
      key: "stops",
      label: t("driving.stops"),
      value: formatTripNumber(metrics?.stopCount ?? 0, isRTL),
      unit: "",
      icon: MapPinIcon,
      color: Theme.danger,
    },
  ];

  const gpsErrorMessage =
    session.gpsStatus === "denied"
      ? t("driving.permissionDenied")
      : session.gpsStatus === "services-disabled"
        ? t("driving.servicesDisabled")
        : t("driving.gpsError");
  const showGpsAlert =
    session.gpsStatus === "denied" ||
    session.gpsStatus === "services-disabled" ||
    session.gpsStatus === "error";

  return (
    <View style={[styles.wrapper, isRTL && GlobalStyles.rtl]}>
      <ScrollView
        ref={scrollRef}
        style={styles.container}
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
                ? `±${accuracyValue} ${t("driving.meters")}`
                : "--"}
            </Text>
            {activeTrip && (
              <Text style={styles.samplingText}>
                {t("driving.samplingEvery").replace(
                  "{seconds}",
                  isRTL
                    ? convertEnglishNumberToPersian(
                        String(session.samplingSeconds),
                      )
                    : String(session.samplingSeconds),
                )}
              </Text>
            )}
          </View>
        </View>

        <View style={styles.actions}>
          <View style={styles.actionButton}>
            <Button
              title={t("driving.startTrip")}
              color="green"
              onPress={() => void session.start()}
              loading={session.isStarting}
              disabled={
                activeTrip !== null || session.isEnding || !session.isHydrated
              }
            />
          </View>
          <View style={styles.actionButton}>
            <Button
              title={t("driving.endTrip")}
              color="red"
              onPress={() => void session.end()}
              loading={session.isEnding}
              disabled={activeTrip === null || session.isStarting}
            />
          </View>
        </View>

        {showGpsAlert && !activeTrip && (
          <View style={styles.alertCard}>
            <TriangleAlertIcon
              size={22}
              color={Theme.danger}
              style={styles.alertIcon}
            />
            <View style={styles.alertContent}>
              <Text style={styles.alertTitle}>
                {session.gpsStatus === "denied"
                  ? t("driving.permissionTitle")
                  : session.gpsStatus === "services-disabled"
                    ? t("driving.servicesDisabledTitle")
                    : t("driving.gpsError")}
              </Text>
              <Text style={styles.alertText}>{gpsErrorMessage}</Text>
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
        )}

        {session.backgroundIssue && (
          <View style={styles.alertCard}>
            <PowerIcon
              size={22}
              color={Theme.warning}
              style={styles.alertIcon}
            />
            <View style={styles.alertContent}>
              <Text style={styles.alertTitle}>
                {t("driving.backgroundNoticeTitle")}
              </Text>
              <Text style={styles.alertText}>
                {session.backgroundIssue === "permission"
                  ? t("driving.backgroundPermissionDenied")
                  : t("driving.backgroundUnavailable")}
              </Text>
              {session.backgroundIssue === "permission" && (
                <Button
                  title={t("driving.openSettings")}
                  variant="subtle"
                  color="orange"
                  onPress={session.openSettings}
                  style={styles.alertButton}
                />
              )}
            </View>
          </View>
        )}

        {activeTrip ? (
          <>
            <View style={styles.activeTripHeader}>
              <View style={styles.activeDot} />
              <Text style={styles.activeTripTitle}>
                {t("driving.tripInProgress")}
              </Text>
              <Text style={styles.activeTripDate}>
                {formatTripDateTime(activeTrip.startedAt, isRTL)}
              </Text>
            </View>

            <View style={styles.metricsGrid}>
              {liveMetrics.map((item) => {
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
                    <View style={styles.metricValueRow}>
                      <Text style={styles.metricValue}>{item.value}</Text>
                      {item.unit !== "" && (
                        <Text style={styles.metricUnit}>{item.unit}</Text>
                      )}
                    </View>
                  </View>
                );
              })}
            </View>
          </>
        ) : summary ? null : (
          <View style={styles.hintCard}>
            <Text style={styles.hintText}>{t("driving.idleHint")}</Text>
          </View>
        )}

        {summary && (
          <Card title={t("driving.tripSummary")} style={styles.summaryCard}>
            <Text style={styles.summaryDate}>
              {formatTripDateTime(summary.startedAt, isRTL)}
            </Text>

            <View style={styles.summaryPrimary}>
              <View style={styles.summaryItem}>
                <Text style={styles.summaryLabel}>{t("driving.distance")}</Text>
                <Text style={styles.summaryValue}>
                  {formatTripDistance(summary.distanceMeters, isRTL, useMiles)}
                </Text>
                <Text style={styles.summaryUnit}>{distanceUnit}</Text>
              </View>
              <View style={styles.summaryItem}>
                <Text style={styles.summaryLabel}>{t("driving.duration")}</Text>
                <Text style={styles.summaryValue}>
                  {formatTripDuration(summary.durationSeconds, isRTL)}
                </Text>
              </View>
              <View style={styles.summaryItem}>
                <Text style={styles.summaryLabel}>
                  {t("driving.averageSpeed")}
                </Text>
                <Text style={styles.summaryValue}>
                  {formatTripSpeed(summary.averageSpeedMps, isRTL, useMiles, 1)}
                </Text>
                <Text style={styles.summaryUnit}>{speedUnit}</Text>
              </View>
            </View>

            <View style={styles.summarySecondary}>
              <View style={styles.summarySecondaryItem}>
                <Text style={styles.summarySecondaryLabel}>
                  {t("driving.maxSpeed")}
                </Text>
                <Text style={styles.summarySecondaryValue}>
                  {formatTripSpeed(summary.maxSpeedMps, isRTL, useMiles, 1)}{" "}
                  {speedUnit}
                </Text>
              </View>
              <View style={styles.summarySecondaryItem}>
                <Text style={styles.summarySecondaryLabel}>
                  {t("driving.movingTime")}
                </Text>
                <Text style={styles.summarySecondaryValue}>
                  {formatTripDuration(summary.movingSeconds, isRTL)}
                </Text>
              </View>
              <View style={styles.summarySecondaryItem}>
                <Text style={styles.summarySecondaryLabel}>
                  {t("driving.stops")}
                </Text>
                <Text style={styles.summarySecondaryValue}>
                  {formatTripNumber(summary.stopCount, isRTL)}
                </Text>
              </View>
            </View>

            <Button
              title={t("driving.export")}
              variant="subtle"
              color="blue"
              onPress={() => void session.exportTrip(summary.id)}
              loading={session.exportingTripId === summary.id}
              disabled={session.exportingTripId !== null}
            />
          </Card>
        )}

        <View style={styles.noticeCard}>
          <View style={styles.noticeHeader}>
            <BatteryWarningIcon size={20} color={Theme.warning} />
            <Text style={styles.noticeTitle}>
              {t("driving.batteryNoticeTitle")}
            </Text>
          </View>
          <Text style={styles.noticeText}>{t("driving.batteryNotice")}</Text>
        </View>

        <View style={styles.noticeCard}>
          <View style={styles.noticeHeader}>
            <PowerIcon size={20} color={Theme.primary} />
            <Text style={styles.noticeTitle}>
              {t("driving.backgroundNoticeTitle")}
            </Text>
          </View>
          <Text style={styles.noticeText}>{t("driving.backgroundNotice")}</Text>
          <Button
            title={t("driving.openSettings")}
            variant="outline"
            color="blue"
            onPress={session.openSettings}
            style={styles.noticeButton}
          />
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>{t("driving.recentTrips")}</Text>
        </View>

        {trips === undefined ? null : trips.length === 0 ? (
          <View style={styles.emptyTrips}>
            <MapPinIcon size={28} color={Theme.textMuted} />
            <Text style={styles.emptyTitle}>{t("driving.noTrips")}</Text>
            <Text style={styles.emptyDescription}>
              {t("driving.noTripsDescription")}
            </Text>
          </View>
        ) : (
          <View style={styles.tripsList}>
            {trips.map((trip) => (
              <View key={trip.id} style={styles.tripRow}>
                <View style={styles.tripRowBody}>
                  <Text style={styles.tripRowDate}>
                    {formatTripDateTime(trip.startedAt, isRTL)}
                  </Text>
                  <Text style={styles.tripRowMeta}>
                    {formatTripDistance(trip.distanceMeters, isRTL, useMiles)}{" "}
                    {distanceUnit} -{" "}
                    {formatTripDuration(trip.durationSeconds, isRTL)} -{" "}
                    {formatTripSpeed(trip.averageSpeedMps, isRTL, useMiles, 1)}{" "}
                    {speedUnit}
                  </Text>
                </View>
                <Pressable
                  onPress={() => void session.exportTrip(trip.id)}
                  disabled={session.exportingTripId !== null}
                  style={({ pressed }) => [
                    styles.exportButton,
                    pressed && styles.exportButtonPressed,
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel={t("driving.export")}
                >
                  {session.exportingTripId === trip.id ? (
                    <ActivityIndicator size="small" color={Theme.primary} />
                  ) : (
                    <Share2Icon size={20} color={Theme.primary} />
                  )}
                </Pressable>
              </View>
            ))}
          </View>
        )}

        <View style={styles.bottomSpacer} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    backgroundColor: Theme.background,
  },
  container: {
    flex: 1,
  },
  content: {
    padding: 16,
  },
  speedCard: {
    backgroundColor: Theme.surface,
    borderRadius: 20,
    paddingTop: 16,
    paddingHorizontal: 16,
    paddingBottom: 12,
    marginBottom: 14,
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
    marginTop: 2,
  },
  accuracyText: {
    fontSize: 12,
    color: Theme.textMuted,
  },
  samplingText: {
    fontSize: 12,
    color: Theme.textSecondary,
  },
  actions: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 14,
  },
  actionButton: {
    flex: 1,
  },
  alertCard: {
    flexDirection: "row",
    gap: 10,
    backgroundColor: Theme.surface,
    borderRadius: 16,
    padding: 14,
    marginBottom: 14,
  },
  alertIcon: {
    marginTop: 1,
  },
  alertContent: {
    flex: 1,
  },
  alertTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: Theme.text,
    marginBottom: 4,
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
    height: 42,
  },
  activeTripHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 10,
  },
  activeDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Theme.success,
  },
  activeTripTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: Theme.success,
  },
  activeTripDate: {
    fontSize: 12,
    color: Theme.textMuted,
  },
  metricsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 14,
  },
  metricCard: {
    backgroundColor: Theme.surface,
    borderRadius: 16,
    padding: 12,
    flexBasis: "47%",
    flexGrow: 1,
  },
  metricIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  metricLabel: {
    fontSize: 12,
    color: Theme.textSecondary,
    marginBottom: 3,
  },
  metricValueRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 4,
  },
  metricValue: {
    fontSize: 20,
    fontWeight: "700",
    color: Theme.text,
    fontVariant: ["tabular-nums"],
  },
  metricUnit: {
    fontSize: 11,
    color: Theme.textMuted,
  },
  hintCard: {
    backgroundColor: Theme.surface,
    borderRadius: 16,
    padding: 14,
    marginBottom: 14,
  },
  hintText: {
    fontSize: 13,
    lineHeight: 20,
    color: Theme.textSecondary,
  },
  summaryCard: {
    backgroundColor: Theme.surface,
    borderRadius: 18,
    padding: 16,
    marginBottom: 14,
  },
  summaryDate: {
    fontSize: 12,
    color: Theme.textMuted,
    marginBottom: 10,
  },
  summaryPrimary: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 14,
  },
  summaryItem: {
    flex: 1,
  },
  summaryLabel: {
    fontSize: 11,
    color: Theme.textSecondary,
    marginBottom: 3,
  },
  summaryValue: {
    fontSize: 20,
    fontWeight: "700",
    color: Theme.text,
    fontVariant: ["tabular-nums"],
  },
  summaryUnit: {
    fontSize: 11,
    color: Theme.textMuted,
    marginTop: 1,
  },
  summarySecondary: {
    flexDirection: "row",
    gap: 8,
    backgroundColor: Theme.surfaceAlt,
    borderRadius: 12,
    padding: 10,
    marginBottom: 12,
  },
  summarySecondaryItem: {
    flex: 1,
  },
  summarySecondaryLabel: {
    fontSize: 10,
    color: Theme.textSecondary,
    marginBottom: 2,
  },
  summarySecondaryValue: {
    fontSize: 12,
    fontWeight: "600",
    color: Theme.text,
  },
  noticeCard: {
    backgroundColor: Theme.surface,
    borderRadius: 16,
    padding: 14,
    marginBottom: 14,
  },
  noticeHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 6,
  },
  noticeTitle: {
    flex: 1,
    fontSize: 13,
    fontWeight: "700",
    color: Theme.text,
  },
  noticeText: {
    fontSize: 12,
    lineHeight: 18,
    color: Theme.textSecondary,
  },
  noticeButton: {
    marginTop: 10,
    height: 42,
  },
  sectionHeader: {
    marginTop: 2,
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: Theme.text,
  },
  emptyTrips: {
    alignItems: "center",
    backgroundColor: Theme.surface,
    borderRadius: 16,
    paddingVertical: 22,
    paddingHorizontal: 16,
    gap: 6,
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: Theme.text,
  },
  emptyDescription: {
    fontSize: 12,
    lineHeight: 18,
    textAlign: "center",
    color: Theme.textSecondary,
  },
  tripsList: {
    gap: 8,
  },
  tripRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: Theme.surface,
    borderRadius: 14,
    padding: 12,
  },
  tripRowBody: {
    flex: 1,
  },
  tripRowDate: {
    fontSize: 13,
    fontWeight: "600",
    color: Theme.text,
    marginBottom: 2,
  },
  tripRowMeta: {
    fontSize: 11,
    color: Theme.textSecondary,
  },
  exportButton: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: `${Theme.primary}12`,
  },
  exportButtonPressed: {
    opacity: 0.6,
  },
  bottomSpacer: {
    height: 24,
  },
});
