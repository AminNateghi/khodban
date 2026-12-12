import { Stack } from "expo-router";
import { ScreenStyle } from "@/constants";

export default function TripsLayout() {
  return (
    <Stack screenOptions={{ ...ScreenStyle }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="active" />
      <Stack.Screen name="[id]" />
    </Stack>
  );
}
