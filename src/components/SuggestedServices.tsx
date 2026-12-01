import { Pressable, ScrollView, StyleSheet } from "react-native";
import { Text } from "@/components/Text";
import { Theme } from "@/constants";
import {
  SUGGESTED_SERVICES,
  type SuggestedService,
} from "@/constants/suggested-services";
import { useTranslation } from "@/languages/useTranslation";
import { getServiceTypeTitle, type ServiceDto } from "@/types/interfaces";
import { Card } from "./Card";

interface Props {
  services: ServiceDto[];
  reminderTypes: string[];
  onSelect: (suggestion: SuggestedService) => void;
}

export function SuggestedServices({ reminderTypes, onSelect }: Props) {
  const { t } = useTranslation();

  return (
    <Card style={styles.section} title={t("reminders.suggestionsTitle")}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.carousel}
      >
        {SUGGESTED_SERVICES.map((suggestion) => {
          const { serviceType } = suggestion;
          const hasReminder = reminderTypes.includes(serviceType);

          return (
            <>
              {!hasReminder && (
                <Pressable
                  key={serviceType}
                  accessibilityRole="button"
                  accessibilityLabel={`${t("reminders.suggestionAction")}: ${getServiceTypeTitle(serviceType, t)}`}
                  style={({ pressed }) => [
                    styles.card,
                    pressed && styles.cardPressed,
                  ]}
                  onPress={() => onSelect(suggestion)}
                >
                  <Text style={styles.serviceName}>
                    {getServiceTypeTitle(serviceType, t)}
                  </Text>
                  <Text style={[styles.action]}>
                    {t("reminders.suggestionAction")}
                  </Text>
                </Pressable>
              )}
            </>
          );
        })}
      </ScrollView>
    </Card>
  );
}

const styles = StyleSheet.create({
  section: {
    marginBottom: 20,
  },
  carousel: {
    flexDirection: "row",
    gap: 12,
    paddingEnd: 16,
  },
  card: {
    width: 260,
    justifyContent: "space-between",
    padding: 16,
    backgroundColor: Theme.surface,
    borderRadius: 16,
  },
  cardPressed: {
    opacity: 0.8,
  },
  serviceName: {
    color: Theme.text,
    fontSize: 16,
    fontWeight: 600,
  },
  action: {
    color: Theme.primary,
    fontSize: 13,
    fontWeight: 600,
  },
});
