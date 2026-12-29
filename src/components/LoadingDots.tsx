import { useEffect, useRef } from "react";
import { Animated, Easing, View, useColorScheme } from "react-native";

export default function LoadingDots() {
  const dark = useColorScheme() === "dark";
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const pulse = Animated.loop(Animated.timing(progress, {
      toValue: 1,
      duration: 1200,
      easing: Easing.linear,
      useNativeDriver: true,
    }));
    pulse.start();
    return () => pulse.stop();
  }, [progress]);

  return (
    <View accessible accessibilityLabel="Loading" accessibilityRole="progressbar"
      style={{ flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center",
        gap: 8, backgroundColor: dark ? "#000" : "#fff" }}>
      {[0, 1, 2].map(index => {
        const phase = index / 6;
        const pulse = progress.interpolate({
          inputRange: [phase - 0.5, phase, phase + 0.5, phase + 1],
          outputRange: [1, 0.25, 1, 0.25],
        });
        return (
          <Animated.View key={index} style={{
            width: 8, height: 8, borderRadius: 4, backgroundColor: dark ? "#0A84FF" : "#0071E3",
            opacity: pulse,
            transform: [{ scale: pulse.interpolate({ inputRange: [0.25, 1], outputRange: [0.8, 1.1] }) }],
          }} />
        );
      })}
    </View>
  );
}
