import { StyleSheet, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { Text } from "@/components/Text";
import { Theme } from "@/constants";

const WIDTH = 240;
const HEIGHT = 152;
const RADIUS = 92;
const CENTER_X = WIDTH / 2;
const CENTER_Y = 128;
const START_X = CENTER_X - RADIUS;
const END_X = CENTER_X + RADIUS;
const ARC_LENGTH = Math.PI * RADIUS;
const ARC_PATH = `M ${START_X} ${CENTER_Y} A ${RADIUS} ${RADIUS} 0 0 1 ${END_X} ${CENTER_Y}`;

type Props = {
  value: string;
  unit: string;
  progress: number;
  active: boolean;
  alerting?: boolean;
  accessibilityLabel: string;
};

export function SpeedGauge({
  value,
  unit,
  progress,
  active,
  alerting = false,
  accessibilityLabel,
}: Props) {
  const clampedProgress = Math.min(1, Math.max(0, progress));
  const progressLength = ARC_LENGTH * clampedProgress;

  return (
    <View
      style={[styles.container, alerting && styles.alertingContainer]}
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
    >
      <Svg width={WIDTH} height={HEIGHT} viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
        <Path
          d={ARC_PATH}
          fill="none"
          stroke={Theme.borderLight}
          strokeWidth={16}
          strokeLinecap="round"
        />
        <Path
          d={ARC_PATH}
          fill="none"
          stroke={
            active
              ? alerting
                ? Theme.warning
                : Theme.primary
              : Theme.textMuted
          }
          strokeWidth={16}
          strokeLinecap="round"
          strokeDasharray={`${ARC_LENGTH} ${ARC_LENGTH}`}
          strokeDashoffset={ARC_LENGTH - progressLength}
        />
      </Svg>

      <View style={styles.content} pointerEvents="none">
        <Text
          style={[
            styles.value,
            !active && styles.inactiveValue,
            alerting && styles.alertingText,
          ]}
        >
          {value}
        </Text>
        <Text style={[styles.unit, alerting && styles.alertingText]}>
          {unit}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: WIDTH,
    height: HEIGHT,
    alignSelf: "center",
    justifyContent: "center",
    alignItems: "center",
  },
  alertingContainer: {
    backgroundColor: Theme.danger,
    borderRadius: 18,
  },
  content: {
    position: "absolute",
    top: 58,
    left: 0,
    right: 0,
    alignItems: "center",
  },
  value: {
    fontSize: 50,
    lineHeight: 58,
    fontWeight: "700",
    color: Theme.text,
    fontVariant: ["tabular-nums"],
  },
  inactiveValue: {
    color: Theme.textMuted,
  },
  alertingText: {
    color: Theme.surface,
  },
  unit: {
    marginTop: -2,
    fontSize: 15,
    fontWeight: "600",
    color: Theme.textSecondary,
  },
});
