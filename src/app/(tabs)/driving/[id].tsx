import { router, useLocalSearchParams, useNavigation } from "expo-router";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  ClockIcon,
  GaugeIcon,
  RouteIcon,
} from "lucide-react-native";
import { useLayoutEffect, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, View } from "react-native";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/Button";
import { ConfirmationDialog } from "@/components/ConfirmationDialog";
import { Toast } from "@/components/CustomToast";
import { Input } from "@/components/Input";
import { Text } from "@/components/Text";
import { GlobalStyles, Theme } from "@/constants";
import { useTranslation } from "@/languages/useTranslation";
import { useActiveVehicle } from "@/repositories/active-vehicle";
import {
  useDeleteTrip,
  useTrip,
  useUpdateTrip,
} from "@/repositories/trip-repository";
import {
  formatTripDateTime,
  formatTripDistance,
  formatTripDuration,
  formatTripNumber,
  formatTripSpeed,
  isMilesDistanceUnit,
  speedUnitLabel,
} from "@/utils/trip-format";
import {
  parseOdometerDraft,
  type TripFormData,
  tripSchema,
} from "@/types/trip-schema";
import { exportTripToCsv } from "@/utils/trip-export";
import { DoubleLabel } from "@/components/DoubleLabel";
import { IconButton } from "@/components/IconButton";

const defaultTripValues = {
  name: "",
  startOdometer: "",
  endOdometer: "",
  startLocationName: "",
  endLocationName: "",
  note: "",
};

export default function TripDetailsScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const id = Number(params.id);
  const tripId = Number.isSafeInteger(id) && id > 0 ? id : null;
  const navigation = useNavigation();
  const { t, isRTL, distanceUnit } = useTranslation();
  const { data: vehicle } = useActiveVehicle();
  const { data: trip, isError, isLoading, refetch } = useTrip(tripId);
  const { mutateAsync: deleteTrip, isPending: isDeleting } = useDeleteTrip();
  const { mutateAsync: updateTrip, isPending: isUpdating } = useUpdateTrip();
  const [isSharing, setIsSharing] = useState(false);
  const [deleteVisible, setDeleteVisible] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const {
    control,
    reset,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(tripSchema(t)),
    defaultValues: defaultTripValues,
  });
  const useMiles = isMilesDistanceUnit(vehicle?.distanceUnit);
  const speedUnit = speedUnitLabel(useMiles);

  useLayoutEffect(() => {
    navigation.setOptions({
      title: t("driving.tripDetails"),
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

  const handleShare = async () => {
    if (!trip) return;

    setIsSharing(true);
    try {
      await exportTripToCsv(trip.id, t("driving.shareTrip"));
      Toast({ text: t("driving.exportSuccess"), type: "success" });
    } catch (error) {
      console.error("Could not share trip", error);
      Toast({ text: t("driving.exportFailed"), type: "error" });
    } finally {
      setIsSharing(false);
    }
  };

  const handleDelete = async () => {
    if (!trip) return;

    try {
      await deleteTrip(trip.id);
      Toast({ text: t("common.deleted"), type: "success" });
      router.back();
    } catch (error) {
      console.error("Could not delete trip", error);
      Toast({ text: t("driving.deleteFailed"), type: "error" });
    } finally {
      setDeleteVisible(false);
    }
  };

  const startEditing = () => {
    if (!trip) return;
    reset({
      name: trip.name ?? "",
      startOdometer:
        trip.startOdometer === null ? "" : String(trip.startOdometer),
      endOdometer: trip.endOdometer === null ? "" : String(trip.endOdometer),
      startLocationName: trip.startLocationName ?? "",
      endLocationName: trip.endLocationName ?? "",
      note: trip.note ?? "",
    });
    setIsEditing(true);
  };

  const cancelEditing = () => {
    reset(defaultTripValues);
    setIsEditing(false);
  };

  const handleUpdate = async (values: TripFormData) => {
    if (!trip) return;

    try {
      await updateTrip({
        id: trip.id,
        name: values.name.trim() || null,
        startOdometer: parseOdometerDraft(values.startOdometer),
        endOdometer: parseOdometerDraft(values.endOdometer),
        startLocationName: values.startLocationName.trim() || null,
        endLocationName: values.endLocationName.trim() || null,
        note: values.note.trim() || null,
      });
      setIsEditing(false);
      Toast({ text: t("driving.tripUpdated"), type: "success" });
    } catch (error) {
      console.error("Could not update trip", error);
      Toast({ text: t("driving.tripUpdateFailed"), type: "error" });
    }
  };

  if (isLoading || (tripId !== null && trip === undefined && !isError)) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={Theme.primary} />
      </View>
    );
  }

  if (isError && trip === undefined) {
    return (
      <View style={[styles.centered, isRTL && GlobalStyles.rtl]}>
        <Text style={styles.notFound}>{t("driving.tripLoadFailed")}</Text>
        <Button
          title={t("driving.retry")}
          variant="subtle"
          onPress={() => void refetch()}
        />
      </View>
    );
  }

  if (!trip) {
    return (
      <View style={[styles.centered, isRTL && GlobalStyles.rtl]}>
        <Text style={styles.notFound}>{t("driving.tripNotFound")}</Text>
        <Button
          title={t("common.close")}
          variant="subtle"
          onPress={() => router.back()}
        />
      </View>
    );
  }

  const metrics = [
    {
      key: "distance",
      label: t("driving.distance"),
      value: `${formatTripDistance(trip.distanceMeters, isRTL, useMiles)} ${distanceUnit}`,
      icon: RouteIcon,
      color: Theme.primary,
    },
    {
      key: "duration",
      label: t("driving.duration"),
      value: formatTripDuration(trip.durationSeconds, isRTL),
      icon: ClockIcon,
      color: Theme.purple,
    },
    {
      key: "averageSpeed",
      label: t("driving.averageSpeed"),
      value: `${formatTripSpeed(trip.averageSpeedMps, isRTL, useMiles, 1)} ${speedUnit}`,
      icon: GaugeIcon,
      color: Theme.success,
    },
    {
      key: "maxSpeed",
      label: t("driving.maxSpeed"),
      value: `${formatTripSpeed(trip.maxSpeedMps, isRTL, useMiles, 1)} ${speedUnit}`,
      icon: GaugeIcon,
      color: Theme.orange,
    },
  ];

  return (
    <ScrollView
      style={[styles.wrapper, isRTL && GlobalStyles.rtl]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.tripNameCard}>
        {isEditing ? (
          <Controller
            control={control}
            name="name"
            render={({ field: { value, onChange, onBlur } }) => (
              <Input
                label={t("driving.tripName")}
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                placeholder={t("driving.tripNamePlaceholder")}
                maxLength={100}
                error={errors.name?.message}
              />
            )}
          />
        ) : (
          <Text style={styles.tripName}>
            {trip.name || t("driving.unnamedTrip")}
          </Text>
        )}
      </View>

      <View style={styles.summaryCard}>
        <DoubleLabel
          topLabel={formatTripDateTime(trip.startedAt, isRTL)}
          bottomLabel={t("driving.startTrip")}
          size="small"
        />
        <DoubleLabel
          topLabel={trip.endedAt ? formatTripDateTime(trip.endedAt, isRTL) : ""}
          bottomLabel={t("driving.endTrip")}
          size="small"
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

      {isEditing ? (
        <View style={styles.odometerCard}>
          <Controller
            control={control}
            name="startOdometer"
            render={({ field: { value, onChange, onBlur } }) => (
              <Input
                label={t("driving.startOdometer")}
                value={value}
                keyboardType="number-pad"
                maxLength={15}
                onBlur={onBlur}
                onChangeText={onChange}
                error={errors.startOdometer?.message}
              />
            )}
          />
          <Controller
            control={control}
            name="endOdometer"
            render={({ field: { value, onChange, onBlur } }) => (
              <Input
                label={t("driving.finalOdometer")}
                value={value}
                keyboardType="number-pad"
                maxLength={15}
                onBlur={onBlur}
                onChangeText={onChange}
                error={errors.endOdometer?.message}
              />
            )}
          />
        </View>
      ) : (
        <View style={styles.odometerCard}>
          <View style={styles.odometerRow}>
            <Text style={styles.odometerLabel}>
              {t("driving.startOdometer")}
            </Text>
            <Text style={styles.odometerValue}>
              {trip.startOdometer === null
                ? "—"
                : `${formatTripNumber(trip.startOdometer, isRTL)} ${distanceUnit}`}
            </Text>
          </View>
          <View style={styles.odometerRow}>
            <Text style={styles.odometerLabel}>
              {t("driving.finalOdometer")}
            </Text>
            <Text style={styles.odometerValue}>
              {trip.endOdometer === null
                ? "—"
                : `${formatTripNumber(trip.endOdometer, isRTL)} ${distanceUnit}`}
            </Text>
          </View>
        </View>
      )}

      <View style={styles.locationsCard}>
        {isEditing ? (
          <>
            <Controller
              control={control}
              name="startLocationName"
              render={({ field: { value, onChange, onBlur } }) => (
                <Input
                  label={t("driving.startLocation")}
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  placeholder={t("driving.locationNamePlaceholder")}
                  maxLength={160}
                  error={errors.startLocationName?.message}
                />
              )}
            />
            <Controller
              control={control}
              name="endLocationName"
              render={({ field: { value, onChange, onBlur } }) => (
                <Input
                  label={t("driving.endLocation")}
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  placeholder={t("driving.locationNamePlaceholder")}
                  maxLength={160}
                  error={errors.endLocationName?.message}
                />
              )}
            />
          </>
        ) : (
          <>
            <View style={styles.locationRow}>
              <Text style={styles.locationLabel}>
                {t("driving.startLocation")}
              </Text>
              <Text style={[styles.locationValue]}>
                {trip.startLocationName || t("driving.locationNameEmpty")}
              </Text>
            </View>
            <View style={styles.locationRow}>
              <Text style={styles.locationLabel}>
                {t("driving.endLocation")}
              </Text>
              <Text style={[styles.locationValue]}>
                {trip.endLocationName || t("driving.locationNameEmpty")}
              </Text>
            </View>
          </>
        )}
      </View>

      <View style={styles.noteCard}>
        {isEditing ? (
          <Controller
            control={control}
            name="note"
            render={({ field: { value, onChange, onBlur } }) => (
              <Input
                label={t("driving.tripDescription")}
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                placeholder={t("driving.tripDescriptionPlaceholder")}
                multiline
                maxLength={2000}
                error={errors.note?.message}
                style={[styles.noteInput, isRTL && GlobalStyles.rtl]}
              />
            )}
          />
        ) : (
          <>
            <Text style={styles.noteLabel}>{t("driving.tripDescription")}</Text>
            <Text style={styles.noteValue}>
              {trip.note || t("driving.tripDescriptionEmpty")}
            </Text>
          </>
        )}
      </View>

      <View style={styles.secondaryStats}>
        <View style={styles.secondaryItem}>
          <Text style={styles.secondaryLabel}>{t("driving.movingTime")}</Text>
          <Text style={styles.secondaryValue}>
            {formatTripDuration(trip.movingSeconds, isRTL)}
          </Text>
        </View>
        <View style={styles.secondaryItem}>
          <Text style={styles.secondaryLabel}>{t("driving.stops")}</Text>
          <Text style={styles.secondaryValue}>
            {formatTripNumber(trip.stopCount, isRTL)}
          </Text>
        </View>
      </View>

      {isEditing ? (
        <View style={styles.actions}>
          <Button
            title={t("common.save")}
            onPress={handleSubmit(handleUpdate)}
            loading={isUpdating}
            disabled={isSharing || isDeleting}
            style={styles.actionButton}
          />
          <Button
            title={t("common.cancel")}
            variant="subtle"
            onPress={cancelEditing}
            disabled={isUpdating}
            style={styles.actionButton}
          />
        </View>
      ) : (
        <View style={styles.actions}>
          <Button
            title={t("driving.editTrip")}
            onPress={startEditing}
            variant="subtle"
            style={styles.actionButton}
          />
          <Button
            title={t("driving.shareTrip")}
            onPress={() => void handleShare()}
            loading={isSharing}
            disabled={isDeleting}
            variant="subtle"
            style={styles.actionButton}
          />
          <Button
            title={t("driving.deleteTrip")}
            variant="subtle"
            color="red"
            onPress={() => setDeleteVisible(true)}
            disabled={isSharing || isDeleting}
            style={styles.actionButton}
          />
        </View>
      )}
      <ConfirmationDialog
        visible={deleteVisible}
        message={t("driving.confirmDeleteTrip")}
        confirmText={t("driving.deleteTrip")}
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleteVisible(false)}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    backgroundColor: Theme.background,
  },
  content: {
    padding: 16,
    gap: 12,
  },
  tripNameCard: {
    backgroundColor: Theme.surface,
    borderRadius: 16,
    padding: 14,
  },
  tripName: {
    fontSize: 20,
    fontWeight: "700",
    color: Theme.text,
  },
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
    padding: 24,
    backgroundColor: Theme.background,
  },
  notFound: {
    color: Theme.textSecondary,
    textAlign: "center",
  },
  summaryCard: {
    backgroundColor: Theme.surface,
    borderRadius: 16,
    padding: 16,
    flexDirection: "row",
  },

  metricsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  metricCard: {
    flexBasis: "47%",
    flexGrow: 1,
    backgroundColor: Theme.surface,
    borderRadius: 16,
    padding: 12,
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
  metricValue: {
    fontSize: 15,
    fontWeight: "700",
    color: Theme.text,
  },
  odometerCard: {
    backgroundColor: Theme.surface,
    borderRadius: 16,
    padding: 14,
    gap: 10,
  },
  locationsCard: {
    backgroundColor: Theme.surface,
    borderRadius: 16,
    padding: 14,
    gap: 10,
  },
  locationRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
  },
  locationLabel: {
    flex: 1,
    fontSize: 12,
    color: Theme.textSecondary,
  },
  locationValue: {
    flex: 2,
    fontSize: 13,
    fontWeight: "600",
    color: Theme.text,
    textAlign: "right",
  },
  noteCard: {
    backgroundColor: Theme.surface,
    borderRadius: 16,
    padding: 14,
    gap: 8,
  },
  noteLabel: {
    fontSize: 12,
    color: Theme.textSecondary,
  },
  noteValue: {
    fontSize: 14,
    color: Theme.text,
  },
  noteInput: {
    minHeight: 96,
    textAlignVertical: "top",
    paddingTop: 10,
  },
  odometerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
  },
  odometerLabel: {
    flex: 1,
    fontSize: 12,
    color: Theme.textSecondary,
  },
  odometerValue: {
    fontSize: 12,
    fontWeight: "600",
    color: Theme.text,
  },
  secondaryStats: {
    flexDirection: "row",
    gap: 10,
  },
  secondaryItem: {
    flex: 1,
    backgroundColor: Theme.surfaceAlt,
    borderRadius: 12,
    padding: 12,
  },
  secondaryLabel: {
    fontSize: 11,
    color: Theme.textSecondary,
    marginBottom: 4,
  },
  secondaryValue: {
    fontSize: 13,
    fontWeight: "600",
    color: Theme.text,
  },
  actions: {
    gap: 10,
  },
  actionButton: {
    minHeight: 48,
  },
});
