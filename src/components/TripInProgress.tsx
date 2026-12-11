import { useDrivingSession } from "@/hooks/useDrivingSession";
import { useTranslation } from "@/languages/useTranslation";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "./Text";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react-native";
import { GlobalStyles, Theme } from "@/constants";
import { router } from "expo-router";

export function TripInProgress() {
  const { t, isRTL } = useTranslation();
  const session = useDrivingSession();

  return (
    session.activeTrip && (
      <Pressable onPress={() => router.push("/driving/active")}>
        <View style={[styles.nextService, isRTL && GlobalStyles.rtl]}>
          <Text style={styles.reminderText}>{t("driving.tripInProgress")}</Text>
          {isRTL ? (
            <ChevronLeftIcon size={14} color={Theme.green} />
          ) : (
            <ChevronRightIcon size={14} color={Theme.green} />
          )}
        </View>
      </Pressable>
    )
  );
}

const styles = StyleSheet.create({
  nextService: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: Theme.green + 15,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  reminderText: {
    fontSize: 11,
    fontWeight: 600,
    color: Theme.green,
  },
});
