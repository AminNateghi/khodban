import { Stack } from "expo-router";
import { ScreenStyle } from "@/constants";

export default function DrivingLayout() {
  return (
    <Stack screenOptions={{ ...ScreenStyle }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="active" />
      <Stack.Screen name="[id]" />
    </Stack>
  );
}
