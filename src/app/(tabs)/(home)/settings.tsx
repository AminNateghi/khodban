import { IconButton } from "@/components/IconButton";
import { NotificationSettings } from "@/components/NotificationSettings";
import { TripTrackingSettings } from "@/components/TripTrackingSettings";
import { Theme } from "@/constants";
import { useTranslation } from "@/languages/useTranslation";
import { router, useNavigation } from "expo-router";
import { ArrowLeftIcon, ArrowRightIcon } from "lucide-react-native";
import { useLayoutEffect } from "react";
import { ScrollView, StyleSheet } from "react-native";

export default function SettingsScreen() {
  const { t, isRTL } = useTranslation();
  const navigation = useNavigation();

  useLayoutEffect(() => {
    navigation.setOptions({
      title: t("menus.settings"),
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

  return (
    <ScrollView
      style={[styles.container, { direction: isRTL ? "rtl" : "ltr" }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <TripTrackingSettings />
      <NotificationSettings />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.background,
  },
  content: {
    padding: 20,
  },
});
