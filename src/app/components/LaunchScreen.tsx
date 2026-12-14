import * as SplashScreen from "expo-splash-screen";
import LottieView from "lottie-react-native";
import { useRef, useState } from "react";
import { Platform, StyleSheet, View } from "react-native";
import useTheme from "../hooks/useTheme";

const darkAnimation = require("../../../assets/lottie/aham-dark.json");
const lightAnimation = require("../../../assets/lottie/aham-light.json");

export default function LaunchScreen({ onFinish }: { onFinish: () => void }) {
  const { resolvedMode } = useTheme();
  const isDark = resolvedMode === "dark";
  const animationRef = useRef<any>(null);
  const isWeb = Platform.OS === "web";
  const [isAnimationLayoutReady, setIsAnimationLayoutReady] = useState(isWeb);

  const handleAnimationLayout = () => {
    if (isWeb) {
      SplashScreen.hideAsync();
      return;
    }

    requestAnimationFrame(() => {
      setTimeout(() => {
        setIsAnimationLayoutReady(true);
        animationRef.current?.pause();
        SplashScreen.hideAsync();

        setTimeout(() => {
          animationRef.current?.play();
          setTimeout(() => {
            onFinish();
          }, 4500);
        }, 350);
      }, 50);
    });
  };

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: isDark ? "#000000" : "#FFFFFF" },
      ]}
    >
      <LottieView
        ref={animationRef}
        source={isDark ? darkAnimation : lightAnimation}
        autoPlay={isWeb}
        loop={false}
        style={[styles.animation, { opacity: isAnimationLayoutReady ? 1 : 0 }]}
        renderMode="HARDWARE"
        onLayout={handleAnimationLayout}
        onAnimationFinish={() => {
          setTimeout(() => {
            onFinish();
          }, 250);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  animation: {
    width: "100%",
    height: "100%",
  },
});
