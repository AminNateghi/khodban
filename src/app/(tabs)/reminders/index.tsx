import { PlusIcon, TimerIcon } from "lucide-react-native";
import { useLayoutEffect, useMemo } from "react";
import { FlatList, StyleSheet, View } from "react-native";
import { EmptyState } from "@/components/EmptyState";
import { SuggestedServices } from "@/components/SuggestedServices";
import { Theme } from "@/constants";
import { useTranslation } from "@/languages/useTranslation";
import { useReminders } from "@/repositories/reminder-repository";
import { ReminderCard } from "@/components/ReminderCard";
import { getReminders } from "@/utils/service-reminders";
import { useServices } from "@/repositories/service-repository";
import { useFuels } from "@/repositories/fuel-repository";
import { useExpenses } from "@/repositories/expense-repository";
import { router, useNavigation } from "expo-router";
import { FloatButton } from "@/components/FloatButton";
import { useNavigationGuard } from "@/hooks/useNavigationGuard";
import { useToday } from "@/hooks/useToday";
import { useActiveVehicle } from "@/repositories/active-vehicle";
import { TripInProgress } from "@/components/TripInProgress";

export default function RemindersScreen() {
  const { t, isRTL } = useTranslation();
  const navigateOnce = useNavigationGuard();
  const navigation = useNavigation();
  const today = useToday();

  const { data } = useReminders();
  const { data: activeVehicle } = useActiveVehicle();
  const { data: services } = useServices();
  const { data: fuels } = useFuels();
  const { data: expenses } = useExpenses();

  useLayoutEffect(() => {
    navigation.setOptions({
      title: t("menus.reminders"),
      headerLargeTitle: true,
      headerTitleAlign: "center",
      headerLeft: () => (isRTL ? <TripInProgress /> : <></>),
      headerRight: () => (isRTL ? <></> : <TripInProgress />),
    });
  }, [navigation, t, isRTL]);

  const reminders = useMemo(() => {
    if (!data || !services || !fuels || !expenses) return [];

    return getReminders(
      data,
      {
        services,
        fuels,
        expense: expenses,
      },
      today,
    );
  }, [data, services, fuels, expenses, today]);

  return (
    <View style={[styles.wrapper, isRTL && { direction: "rtl" }]}>
      {!activeVehicle?.sold && (
        <FloatButton
          icon={PlusIcon}
          text={t("reminders.createTitle")}
          color={Theme.green}
          placement={isRTL ? "bottomLeft" : "bottomRight"}
          onPress={() => navigateOnce(() => router.push("/reminders/form"))}
        />
      )}
      <FlatList
        style={styles.container}
        data={reminders}
        keyExtractor={(reminder) => String(reminder.data.id)}
        renderItem={({ item: reminder }) => (
          <ReminderCard
            reminder={reminder}
            onPress={(id) => {
              navigateOnce(() =>
                router.push({
                  pathname: "/reminders/form",
                  params: { id },
                }),
              );
            }}
          />
        )}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <EmptyState
            icon={TimerIcon}
            title={t("reminders.noReminders")}
            subtitle={t("reminders.noRemindersDescription")}
          />
        }
        ListHeaderComponent={
          !activeVehicle?.sold && activeVehicle?.type === "Car" ? (
            <SuggestedServices
              services={services ?? []}
              reminderTypes={reminders.flatMap((reminder) =>
                reminder.data.serviceType ? [reminder.data.serviceType] : [],
              )}
              onSelect={(suggestion) =>
                navigateOnce(() =>
                  router.push({
                    pathname: "/services/form",
                    params: {
                      suggestionType: suggestion.serviceType,
                    },
                  }),
                )
              }
            />
          ) : undefined
        }
        ListFooterComponent={<View style={styles.listFooter} />}
      />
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
  listFooter: {
    height: 100,
  },
});
