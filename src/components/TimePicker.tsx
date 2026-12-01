import { ClockIcon, XIcon } from "lucide-react-native";
import { useState } from "react";
import { Modal, Pressable, StyleSheet, View } from "react-native";
import { Button } from "@/components/Button";
import { Text } from "@/components/Text";
import { Theme } from "@/constants";
import { useTranslation } from "@/languages/useTranslation";
import { IconButton } from "./IconButton";
import { WheelTimePicker } from "./WheelTimePicker";

interface TimePickerProps {
  label: string;
  value: string;
  onChange: (time: string) => void;
}

function parseTime(value: string) {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value);
  if (!match) return { hour: 0, minute: 0 };
  return { hour: Number(match[1]), minute: Number(match[2]) };
}

export function TimePicker({ label, value, onChange }: TimePickerProps) {
  const { t } = useTranslation();
  const [visible, setVisible] = useState(false);
  const [draftTime, setDraftTime] = useState(value);
  const { hour, minute } = parseTime(draftTime);

  const updateHour = (nextHour: number) => {
    setDraftTime((current) => {
      const { minute: currentMinute } = parseTime(current);
      return `${String(nextHour).padStart(2, "0")}:${String(currentMinute).padStart(2, "0")}`;
    });
  };

  const updateMinute = (nextMinute: number) => {
    setDraftTime((current) => {
      const { hour: currentHour } = parseTime(current);
      return `${String(currentHour).padStart(2, "0")}:${String(nextMinute).padStart(2, "0")}`;
    });
  };

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <Pressable
        style={({ pressed }) => [
          styles.selector,
          pressed && styles.selectorPressed,
        ]}
        onPress={() => {
          setDraftTime(value);
          setVisible(true);
        }}
      >
        <Text style={styles.selectorText}>{value}</Text>
        <ClockIcon size={20} color={Theme.textSecondary} />
      </Pressable>

      <Modal
        visible={visible}
        transparent
        animationType="fade"
        onRequestClose={() => setVisible(false)}
      >
        <View style={styles.overlay}>
          <View style={styles.modal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{t("common.selectTime")}</Text>
              <IconButton icon={<XIcon />} onPress={() => setVisible(false)} />
            </View>
            <WheelTimePicker
              hour={hour}
              minute={minute}
              hourLabel={t("common.hour")}
              minuteLabel={t("common.minute")}
              onHourChange={updateHour}
              onMinuteChange={updateMinute}
            />
            <View style={styles.buttonRow}>
              <Button
                title={t("common.cancel")}
                style={styles.button}
                variant="plain"
                color="gray"
                onPress={() => setVisible(false)}
              />
              <Button
                title={t("common.ok")}
                style={styles.button}
                variant="solid"
                color="blue"
                onPress={() => {
                  onChange(draftTime);
                  setVisible(false);
                }}
              />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: 500,
    color: Theme.text,
    marginBottom: 8,
  },
  selector: {
    height: Theme.height,
    borderWidth: Theme.borderWidth,
    borderColor: Theme.border,
    borderRadius: Theme.borderRadius,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: Theme.surface,
  },
  selectorPressed: {
    borderColor: Theme.primary,
  },
  selectorText: {
    fontSize: Theme.fontSize,
    color: Theme.text,
  },
  overlay: {
    flex: 1,
    backgroundColor: Theme.overlay,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  modal: {
    backgroundColor: Theme.surface,
    borderRadius: 20,
    width: "100%",
    maxWidth: 400,
    overflow: "hidden",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: Theme.borderLight,
  },
  modalTitle: {
    fontSize: Theme.fontSize,
    fontWeight: "bold",
    color: Theme.text,
  },
  button: {
    flex: 1,
    height: 45,
    fontSize: 12,
    fontWeight: 400,
  },
  buttonRow: {
    flexDirection: "row",
    marginTop: 10,
    marginBottom: 10,
    marginHorizontal: 10,
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
});
