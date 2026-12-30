import { useEffect, useState } from "react";
import { getTheme } from "@/storage/theme";
import { darkTheme, lightTheme } from "@/styles/theme";
import { AccessibilityInfo, Animated, Easing, View, useColorScheme } from "react-native";

export default function LoadingDots() {
  const system = useColorScheme();
  const [mode, setMode] = useState("system");
  const [reduceMotion, setReduceMotion] = useState(false);
  const theme = (mode === "system" ? system : mode) === "dark" ? darkTheme : lightTheme;

  useEffect(() => {
    void getTheme().then(setMode).catch(() => setMode("system"));
    void AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion);
    const listener = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduceMotion);
    return () => listener.remove();
  }, []);
  const [progress] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (reduceMotion) return;
    progress.setValue(0);
    const pulse = Animated.loop(Animated.timing(progress, {
      toValue: 1,
      duration: 1200,
      easing: Easing.linear,
      useNativeDriver: true,
    }));
    pulse.start();
    return () => pulse.stop();
  }, [progress, reduceMotion]);

  return (
    <View accessible accessibilityLabel="Loading" accessibilityRole="progressbar"
      style={{ flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center",
        gap: 8, backgroundColor: theme.background }}>
      {[0, 1, 2].map(index => {
        const phase = index / 6;
        const pulse = progress.interpolate({
          inputRange: [phase - 0.5, phase, phase + 0.5, phase + 1],
          outputRange: [1, 0.25, 1, 0.25],
        });
        return (
          <Animated.View key={index} style={{
            width: 8, height: 8, borderRadius: 4, backgroundColor: theme.accent,
            opacity: reduceMotion ? 1 : pulse,
            transform: [{ scale: reduceMotion ? 1 : pulse.interpolate({ inputRange: [0.25, 1], outputRange: [0.8, 1.1] }) }],
          }} />
        );
      })}
    </View>
  );
}
