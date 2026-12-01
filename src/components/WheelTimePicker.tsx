import { useEffect, useRef } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewInstance,
} from "react-native";
import { Text } from "@/components/Text";
import { Theme } from "@/constants";

const ITEM_HEIGHT = 46;
const VISIBLE_ROWS = 5;
const CONTENT_PADDING = (ITEM_HEIGHT * (VISIBLE_ROWS - 1)) / 2;
const HOURS = Array.from({ length: 24 }, (_, index) =>
  String(index).padStart(2, "0"),
);
const MINUTES = Array.from({ length: 60 }, (_, index) =>
  String(index).padStart(2, "0"),
);

type WheelColumnProps = {
  label: string;
  options: string[];
  selectedIndex: number;
  onSelect: (index: number) => void;
};

function WheelColumn({
  label,
  options,
  selectedIndex,
  onSelect,
}: WheelColumnProps) {
  const scrollRef = useRef<ScrollViewInstance | null>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      y: selectedIndex * ITEM_HEIGHT,
      animated: true,
    });
  }, [selectedIndex]);

  const selectAtOffset = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const index = Math.max(
      0,
      Math.min(
        options.length - 1,
        Math.round(event.nativeEvent.contentOffset.y / ITEM_HEIGHT),
      ),
    );
    onSelect(index);
  };

  return (
    <View style={styles.column}>
      <ScrollView
        ref={scrollRef}
        style={styles.wheel}
        contentContainerStyle={styles.wheelContent}
        showsVerticalScrollIndicator={false}
        decelerationRate="normal"
        snapToInterval={ITEM_HEIGHT}
        bounces={false}
        overScrollMode="never"
        onScrollEndDrag={(event) => {
          if (Math.abs(event.nativeEvent.velocity?.y ?? 0) < 0.01) {
            selectAtOffset(event);
          }
        }}
        onMomentumScrollEnd={selectAtOffset}
      >
        {options.map((option, index) => (
          <Pressable
            key={option}
            style={[
              styles.option,
              selectedIndex === index && styles.selectedOption,
            ]}
            onPress={() => {
              scrollRef.current?.scrollTo({
                y: index * ITEM_HEIGHT,
                animated: true,
              });
              onSelect(index);
            }}
          >
            <Text
              style={[
                styles.optionText,
                selectedIndex === index && styles.selectedOptionText,
              ]}
            >
              {option}
            </Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

type WheelTimePickerProps = {
  hour: number;
  minute: number;
  hourLabel: string;
  minuteLabel: string;
  onHourChange: (hour: number) => void;
  onMinuteChange: (minute: number) => void;
};

export function WheelTimePicker({
  hour,
  minute,
  hourLabel,
  minuteLabel,
  onHourChange,
  onMinuteChange,
}: WheelTimePickerProps) {
  return (
    <View style={styles.container}>
      <View style={styles.columns}>
        <WheelColumn
          label={hourLabel}
          options={HOURS}
          selectedIndex={hour}
          onSelect={onHourChange}
        />
        <View style={styles.separatorContainer}>
          <Text style={styles.separator}>:</Text>
        </View>
        <WheelColumn
          label={minuteLabel}
          options={MINUTES}
          selectedIndex={minute}
          onSelect={onMinuteChange}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  columns: {
    flexDirection: "row",
    direction: "ltr",
    alignItems: "flex-end",
    justifyContent: "center",
    gap: 8,
  },
  column: {
    width: 96,
    alignItems: "center",
  },
  columnLabel: {
    height: 28,
    color: Theme.textSecondary,
    fontSize: 13,
    textAlign: "center",
  },
  wheel: {
    height: ITEM_HEIGHT * VISIBLE_ROWS,
    width: "100%",
  },
  wheelContent: {
    paddingVertical: CONTENT_PADDING,
  },
  option: {
    height: ITEM_HEIGHT,
    alignItems: "center",
    justifyContent: "center",
  },
  selectedOption: {
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: Theme.primary,
    backgroundColor: `${Theme.primary}10`,
  },
  optionText: {
    color: Theme.textMuted,
    fontSize: Theme.fontSize,
    textAlign: "center",
  },
  selectedOptionText: {
    color: Theme.primaryDark,
    fontWeight: 600,
  },
  separator: {
    color: Theme.textSecondary,
    fontSize: 24,
  },
  separatorContainer: {
    height: ITEM_HEIGHT * VISIBLE_ROWS,
    justifyContent: "center",
  },
});
