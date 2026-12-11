import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button } from "@/components/Button";
import { Input } from "@/components/Input";
import Modal from "@/components/Modal";
import { Text } from "@/components/Text";
import { Theme } from "@/constants";
import { useTranslation } from "@/languages/useTranslation";
import { convertPersianNumberToEnglish } from "@/utils/number-format";

type Props = {
  visible: boolean;
  title: string;
  description: string;
  label: string;
  value: number;
  minimum?: number;
  confirmText: string;
  loading?: boolean;
  onConfirm: (value: number) => void;
  onCancel: () => void;
};

export function TripOdometerModal({
  visible,
  title,
  description,
  label,
  value,
  minimum = 0,
  confirmText,
  loading = false,
  onConfirm,
  onCancel,
}: Props) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState(String(value));
  const [invalid, setInvalid] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setDraft(String(value));
    setInvalid(false);
  }, [visible, value]);

  const confirm = () => {
    const normalized = convertPersianNumberToEnglish(draft.trim());
    const reading = /^\d+$/.test(normalized) ? Number(normalized) : Number.NaN;
    if (!Number.isSafeInteger(reading) || reading < minimum) {
      setInvalid(true);
      return;
    }

    setInvalid(false);
    onConfirm(reading);
  };

  const close = () => {
    setInvalid(false);
    onCancel();
  };

  return (
    <Modal visible={visible} title={title} onClose={close}>
      <View style={styles.content}>
        <Input
          label={description}
          keyboardType="number-pad"
          maxLength={15}
          error={invalid ? t("driving.invalidOdometer") : undefined}
          onChangeText={(text) => {
            setInvalid(false);
            setDraft(text);
          }}
        />
        <View style={styles.actions}>
          <Button
            title={t("common.cancel")}
            variant="plain"
            color="gray"
            onPress={close}
            style={styles.action}
          />
          <Button
            title={confirmText}
            color="blue"
            onPress={confirm}
            loading={loading}
            disabled={invalid}
            style={styles.action}
          />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 20,
    height: 150,
  },
  actions: {
    flexDirection: "row",
    gap: 10,
  },
  action: {
    flex: 1,
  },
});
