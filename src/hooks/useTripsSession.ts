import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { useFocusEffect } from "expo-router";
import * as Location from "expo-location";
import { Alert, AppState, Linking } from "react-native";
import { DEFAULT_TRIP_SAMPLING_INTERVAL_SECONDS } from "@/constants";
import { useTranslation } from "@/languages/useTranslation";
import { useGetProfile } from "@/repositories/profile-repository";
import { tripQueryKey } from "@/repositories/trip-repository";
import {
  endTrip,
  getTripTrackingState,
  hydrateTripState,
  recordTripLocations,
  startTrip,
  subscribeTripTracking,
  TripTrackingError,
  type StartTripOptions,
} from "@/services/trip-tracker";
import { Toast } from "@/components/CustomToast";
import { queryClient } from "@/utils/query-client";
import { haversineMeters } from "@/utils/geo";

export type GpsStatus =
  | "loading"
  | "ready"
  | "denied"
  | "services-disabled"
  | "error";

export type BackgroundIssue = "permission" | "unavailable" | null;

function resolveIdleSpeed(
  location: Location.LocationObject,
  previous: { latitude: number; longitude: number; timestamp: number } | null,
): number | null {
  const reportedSpeed = location.coords.speed;
  if (
    typeof reportedSpeed === "number" &&
    Number.isFinite(reportedSpeed) &&
    reportedSpeed >= 0
  ) {
    return reportedSpeed;
  }

  if (!previous) return null;

  const deltaSeconds = (location.timestamp - previous.timestamp) / 1000;
  if (deltaSeconds <= 0) return null;

  const distance = haversineMeters(
    previous.latitude,
    previous.longitude,
    location.coords.latitude,
    location.coords.longitude,
  );

  return distance / deltaSeconds;
}

export function useTripsSession() {
  const { t } = useTranslation();
  const tripState = useSyncExternalStore(
    subscribeTripTracking,
    getTripTrackingState,
    getTripTrackingState,
  );
  const { data: profile } = useGetProfile();

  const [idleSpeedMps, setIdleSpeedMps] = useState<number | null>(null);
  const [liveSpeed, setLiveSpeed] = useState<{
    speedMps: number | null;
    timestamp: number;
  } | null>(null);
  const [accuracyMeters, setAccuracyMeters] = useState<number | null>(null);
  const [gpsStatus, setGpsStatus] = useState<GpsStatus>("loading");
  const [gpsAttempt, setGpsAttempt] = useState(0);
  const [appState, setAppState] = useState(AppState.currentState);
  const [isStarting, setIsStarting] = useState(false);
  const [isEnding, setIsEnding] = useState(false);
  const [backgroundIssue, setBackgroundIssue] = useState<BackgroundIssue>(null);
  const [clock, setClock] = useState(() => Date.now());

  const watcherRef = useRef<Location.LocationSubscription | null>(null);
  const idlePreviousRef = useRef<{
    latitude: number;
    longitude: number;
    timestamp: number;
  } | null>(null);

  const activeTrip = tripState.activeTrip;
  const activeTripId = activeTrip?.id ?? null;
  const samplingSeconds =
    profile?.tripSamplingIntervalSeconds ??
    DEFAULT_TRIP_SAMPLING_INTERVAL_SECONDS;

  const notificationOptionsRef = useRef<StartTripOptions>({
    notificationTitle: t("trips.trackingNotificationTitle"),
    notificationBody: t("trips.trackingNotificationBody"),
  });
  notificationOptionsRef.current = {
    notificationTitle: t("trips.trackingNotificationTitle"),
    notificationBody: t("trips.trackingNotificationBody"),
  };

  useEffect(() => {
    void hydrateTripState(notificationOptionsRef.current).catch((error) => {
      console.error("Could not restore trip state", error);
    });
  }, []);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", setAppState);
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (activeTripId === null) return;

    setClock(Date.now());
    const interval = setInterval(() => setClock(Date.now()), 1000);
    return () => clearInterval(interval);
  }, [activeTripId]);

  useEffect(() => {
    idlePreviousRef.current = null;
    setLiveSpeed(null);
    if (activeTripId === null) {
      setIdleSpeedMps(null);
    }
  }, [activeTripId]);

  const stopWatcher = useCallback(() => {
    watcherRef.current?.remove();
    watcherRef.current = null;
  }, []);

  const shouldWatch =
    tripState.isHydrated &&
    appState === "active" &&
    (activeTripId === null || tripState.trackingMode === "foreground");

  useFocusEffect(
    useCallback(() => {
      if (!shouldWatch) return;

      // Referencing the retry counter restarts the watcher after a retry.
      void gpsAttempt;

      let cancelled = false;
      let subscription: Location.LocationSubscription | null = null;

      const startWatching = async () => {
        try {
          setGpsStatus("loading");

          if (!(await Location.hasServicesEnabledAsync())) {
            if (!cancelled) setGpsStatus("services-disabled");
            return;
          }

          let permission = await Location.getForegroundPermissionsAsync();
          if (permission.status !== "granted") {
            permission = await Location.requestForegroundPermissionsAsync();
          }
          if (permission.status !== "granted") {
            if (!cancelled) setGpsStatus("denied");
            return;
          }

          const nextSubscription = await Location.watchPositionAsync(
            {
              accuracy:
                activeTripId !== null
                  ? Location.Accuracy.BestForNavigation
                  : Location.Accuracy.High,
              timeInterval: samplingSeconds * 1000,
              distanceInterval: 0,
            },
            (location) => {
              const nextAccuracy =
                typeof location.coords.accuracy === "number"
                  ? location.coords.accuracy
                  : null;
              setAccuracyMeters(nextAccuracy);

              if (activeTripId !== null) {
                setLiveSpeed({
                  speedMps: resolveIdleSpeed(location, idlePreviousRef.current),
                  timestamp: location.timestamp,
                });
                idlePreviousRef.current = {
                  latitude: location.coords.latitude,
                  longitude: location.coords.longitude,
                  timestamp: location.timestamp,
                };
                void recordTripLocations([location]).catch((error) => {
                  console.error(
                    "Could not record foreground trip point",
                    error,
                  );
                });
                setGpsStatus("ready");
                return;
              }

              setIdleSpeedMps(
                resolveIdleSpeed(location, idlePreviousRef.current),
              );
              idlePreviousRef.current = {
                latitude: location.coords.latitude,
                longitude: location.coords.longitude,
                timestamp: location.timestamp,
              };
              setGpsStatus("ready");
            },
            (reason) => {
              console.error("Location watcher error", reason);
              setGpsStatus("error");
            },
          );

          if (cancelled) {
            nextSubscription.remove();
            return;
          }

          subscription = nextSubscription;
          watcherRef.current = nextSubscription;
          setGpsStatus("ready");
        } catch (error) {
          console.error("Could not start location watcher", error);
          if (!cancelled) setGpsStatus("error");
        }
      };

      void startWatching();

      return () => {
        cancelled = true;
        if (watcherRef.current === subscription) {
          subscription?.remove();
          watcherRef.current = null;
        }
      };
    }, [shouldWatch, activeTripId, samplingSeconds, gpsAttempt]),
  );

  const retryGps = useCallback(() => {
    setGpsAttempt((attempt) => attempt + 1);
  }, []);

  const openSettings = useCallback(() => {
    void Linking.openSettings();
  }, []);

  const start = useCallback(
    async (startOdometer?: number) => {
      if (isStarting || isEnding) return false;

      setIsStarting(true);
      setBackgroundIssue(null);
      stopWatcher();
      idlePreviousRef.current = null;

      try {
        const result = await startTrip({
          ...notificationOptionsRef.current,
          ...(startOdometer === undefined ? {} : { startOdometer }),
        });
        if (result.trackingMode === "foreground") {
          setBackgroundIssue(
            result.backgroundPermissionDenied ? "permission" : "unavailable",
          );
        }
        return true;
      } catch (error) {
        console.error("Could not start trip", error);
        if (error instanceof TripTrackingError) {
          if (error.code === "services-disabled") {
            setGpsStatus("services-disabled");
            Alert.alert(
              t("trips.servicesDisabledTitle"),
              t("trips.servicesDisabled"),
            );
          } else if (error.code === "foreground-permission-denied") {
            setGpsStatus("denied");
            Alert.alert(
              t("trips.permissionTitle"),
              t("trips.permissionDenied"),
            );
          } else {
            Alert.alert(t("trips.startFailed"), t("trips.startFailedMessage"));
          }
        } else {
          Alert.alert(t("trips.startFailed"), t("trips.startFailedMessage"));
        }
        setGpsAttempt((attempt) => attempt + 1);
        return false;
      } finally {
        setIsStarting(false);
      }
    },
    [isStarting, isEnding, stopWatcher, t],
  );

  const end = useCallback(async () => {
    if (isEnding || isStarting) return null;

    setIsEnding(true);
    stopWatcher();

    try {
      const completedTrip = await endTrip();
      if (completedTrip) {
        setBackgroundIssue(null);
        Toast({ text: t("trips.tripSaved"), type: "success" });
        await queryClient.invalidateQueries({
          queryKey: tripQueryKey.list,
        });
      }
      return completedTrip;
    } catch (error) {
      console.error("Could not end trip", error);
      Alert.alert(t("trips.endFailed"), t("trips.endFailedMessage"));
      setGpsAttempt((attempt) => attempt + 1);
      return null;
    } finally {
      setIsEnding(false);
    }
  }, [isEnding, isStarting, stopWatcher, t]);

  const elapsedSeconds =
    activeTrip !== null
      ? Math.max(
          0,
          Math.floor((clock - activeTrip.startedAt.getTime()) / 1000),
          tripState.metrics?.durationSeconds ?? 0,
        )
      : 0;

  const lastRecordedAt = activeTrip
    ? (tripState.metrics?.lastRecordedAt ?? null)
    : null;
  const speedIsStale =
    lastRecordedAt !== null &&
    Date.now() - lastRecordedAt.getTime() >
      Math.max(15_000, samplingSeconds * 3000);
  const liveSpeedIsFresh =
    liveSpeed !== null &&
    Date.now() >= liveSpeed.timestamp &&
    clock - liveSpeed.timestamp <= Math.max(15_000, samplingSeconds * 3000);

  const currentSpeedMps =
    activeTrip !== null
      ? liveSpeedIsFresh && liveSpeed.speedMps !== null
        ? liveSpeed.speedMps
        : speedIsStale
          ? null
          : (tripState.metrics?.lastSpeedMps ?? null)
      : idleSpeedMps;
  const currentAccuracyMeters =
    activeTrip !== null
      ? speedIsStale
        ? null
        : (tripState.metrics?.lastAccuracyMeters ?? null)
      : accuracyMeters;

  return {
    isHydrated: tripState.isHydrated,
    activeTrip,
    metrics: tripState.metrics,
    trackingMode: tripState.trackingMode,
    samplingSeconds,
    elapsedSeconds,
    currentSpeedMps,
    currentAccuracyMeters,
    gpsStatus,
    backgroundIssue,
    isStarting,
    isEnding,
    start,
    end,
    retryGps,
    openSettings,
  };
}
