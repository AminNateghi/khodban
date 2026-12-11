import { router, useNavigation } from "expo-router";
import {
  ClockIcon,
  GaugeIcon,
  MapPinIcon,
  PlayIcon,
  RoadIcon,
  RouteIcon,
} from "lucide-react-native";
import { useLayoutEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  View,
} from "react-native";
import { Button } from "@/components/Button";
import { FloatButton } from "@/components/FloatButton";
import { TripOdometerModal } from "@/components/forms/TripOdometerModal";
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
  formatTripSpeed,
  isMilesDistanceUnit,
  speedUnitLabel,
} from "@/utils/trip-format";

export default function DrivingScreen() {
  const { t, isRTL, distanceUnit } = useTranslation();
  const navigation = useNavigation();
  const session = useDrivingSession();
  const {
    data: trips,
    isError: tripsFailed,
    isLoading: isLoadingTrips,
    refetch: refetchTrips,
  } = useTrips();
  const { data: vehicle } = useActiveVehicle();
  const [startVisible, setStartVisible] = useState(false);
  const useMiles = isMilesDistanceUnit(vehicle?.distanceUnit);
  const speedUnit = speedUnitLabel(useMiles);

  useLayoutEffect(() => {
    navigation.setOptions({
      title: t("menus.driving"),
      headerLargeTitle: true,
      headerTitleAlign: "center",
    });
  }, [navigation, t]);

  const handleStart = async (startOdometer: number) => {
    if (await session.start(startOdometer)) {
      setStartVisible(false);
      router.push("/driving/active");
    }
  };

  return (
    <View style={[styles.wrapper, isRTL && GlobalStyles.rtl]}>
      {session.activeTrip && (
        <Button
          title={t("driving.activeTripInProgress")}
          color="green"
          onPress={() => router.push("/driving/active")}
          style={styles.activeTripButton}
        />
      )}

      {session.isHydrated && !session.activeTrip && !vehicle?.sold && (
        <FloatButton
          icon={PlayIcon}
          text={t("driving.startTrip")}
          color={Theme.road}
          placement={isRTL ? "left" : "right"}
          onPress={() => setStartVisible(true)}
        />
      )}

      <FlatList
        data={trips ?? []}
        keyExtractor={(trip) => String(trip.id)}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <Text style={styles.sectionTitle}>{t("driving.recentTrips")}</Text>
        }
        renderItem={({ item: trip }) => (
          <Pressable
            style={({ pressed }) => [
              styles.tripRow,
              pressed && styles.tripRowPressed,
            ]}
            onPress={() =>
              router.push({
                pathname: "/driving/[id]",
                params: { id: String(trip.id) },
              })
            }
            accessibilityRole="button"
            accessibilityLabel={`${t("driving.tripDetails")}, ${formatTripDateTime(trip.startedAt, isRTL)}`}
          >
            <View style={styles.tripIcon}>
              <RoadIcon size={20} color={Theme.road} />
            </View>
            <View style={styles.tripBody}>
              {trip.name && <Text style={styles.tripDate}>{trip.name}</Text>}
              <Text style={styles.tripDate}>
                {formatTripDateTime(trip.startedAt, isRTL)}
              </Text>
              <View style={styles.tripMeta}>
                <RouteIcon size={13} color={Theme.textSecondary} />
                <Text style={styles.tripMetaText}>
                  {formatTripDistance(trip.distanceMeters, isRTL, useMiles)}{" "}
                  {distanceUnit}
                </Text>
                <ClockIcon size={13} color={Theme.textSecondary} />
                <Text style={styles.tripMetaText}>
                  {formatTripDuration(trip.durationSeconds, isRTL)}
                </Text>
                <GaugeIcon size={13} color={Theme.textSecondary} />
                <Text style={styles.tripMetaText}>
                  {formatTripSpeed(trip.averageSpeedMps, isRTL, useMiles, 1)}{" "}
                  {speedUnit}
                </Text>
              </View>
            </View>
          </Pressable>
        )}
        ListEmptyComponent={
          isLoadingTrips || (trips === undefined && !tripsFailed) ? (
            <View style={styles.loading}>
              <ActivityIndicator size="large" color={Theme.primary} />
            </View>
          ) : tripsFailed ? (
            <View style={styles.emptyTrips}>
              <Text style={styles.emptyDescription}>
                {t("driving.tripsLoadFailed")}
              </Text>
              <Button
                title={t("driving.retry")}
                variant="subtle"
                onPress={() => void refetchTrips()}
                style={styles.retryButton}
              />
            </View>
          ) : (
            <View style={styles.emptyTrips}>
              <MapPinIcon size={28} color={Theme.textMuted} />
              <Text style={styles.emptyTitle}>{t("driving.noTrips")}</Text>
              <Text style={styles.emptyDescription}>
                {t("driving.noTripsDescription")}
              </Text>
            </View>
          )
        }
        ListFooterComponent={<View style={styles.bottomSpacer} />}
      />

      <TripOdometerModal
        visible={startVisible}
        title={t("driving.startOdometer")}
        description={t("driving.startOdometerDescription")}
        label={t("driving.currentOdometer")}
        value={0}
        confirmText={t("driving.startTrip")}
        loading={session.isStarting}
        onConfirm={(startOdometer) => void handleStart(startOdometer)}
        onCancel={() => setStartVisible(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    backgroundColor: Theme.background,
  },
  content: {
    flexGrow: 1,
    padding: 16,
    paddingBottom: 92,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: Theme.text,
    marginBottom: 10,
  },
  activeTripButton: {
    marginHorizontal: 16,
    marginTop: 16,
  },
  tripRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: Theme.surface,
    borderRadius: 14,
    padding: 14,
    marginBottom: 9,
  },
  tripRowPressed: {
    opacity: 0.7,
  },
  tripIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Theme.road + 15,
  },
  tripBody: {
    flex: 1,
    gap: 5,
  },
  tripDate: {
    fontSize: 13,
    fontWeight: "600",
    color: Theme.text,
  },
  tripMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  tripMetaText: {
    paddingEnd: 10,
    fontSize: 11,
    color: Theme.textSecondary,
  },
  loading: {
    paddingVertical: 36,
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
  bottomSpacer: {
    height: 24,
  },
  retryButton: {
    alignSelf: "stretch",
    marginTop: 8,
  },
});
