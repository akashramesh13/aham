import { View, Pressable, StyleSheet, Platform, Keyboard } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import * as Haptics from "expo-haptics";
import useTheme from "../hooks/useTheme";
import { Theme } from "@/types/theme";
import Animated, {
  useAnimatedStyle,
  withSpring,
  withTiming,
  useSharedValue,
  interpolate,
  Extrapolation,
} from "react-native-reanimated";
import { useEffect } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const TAB_WIDTH = 64;
const TAB_MARGIN_X = 4;
const PILL_PADDING = 6;
const STEP_SIZE = TAB_WIDTH + TAB_MARGIN_X * 2;

export default function CustomTabBar({
  activeIndex,
  onTabPress,
}: {
  activeIndex: number;
  onTabPress: (index: number) => void;
}) {
  const { theme, resolvedMode } = useTheme();
  const insets = useSafeAreaInsets();
  const bottomOffset =
    Math.max(insets.bottom, Platform.OS === "ios" ? 10 : 12) + 6;
  const styles = createStyles(theme, resolvedMode === "dark", bottomOffset);

  const keyboardVisible = useSharedValue(0);

  useEffect(() => {
    const showSub = Keyboard.addListener(
      Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow",
      () => {
        keyboardVisible.value = withTiming(1, { duration: 180 });
      }
    );
    const hideSub = Keyboard.addListener(
      Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide",
      () => {
        keyboardVisible.value = withTiming(0, { duration: 180 });
      }
    );
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [keyboardVisible]);

  const containerAnimatedStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateY: interpolate(
          keyboardVisible.value,
          [0, 1],
          [0, 120],
          Extrapolation.CLAMP
        ),
      },
    ],
    opacity: interpolate(
      keyboardVisible.value,
      [0, 0.5],
      [1, 0],
      Extrapolation.CLAMP
    ),
  }));

  const animatedIndicatorStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateX: withSpring(PILL_PADDING + activeIndex * STEP_SIZE + TAB_MARGIN_X, {
          damping: 22,
          stiffness: 260,
          mass: 0.75,
        }),
      },
    ],
  }));

  const routes = [
    { key: "home", label: "Journal", icon: "book", iconOutline: "book-outline" },
    { key: "calendar", label: "Calendar", icon: "calendar", iconOutline: "calendar-outline" },
    { key: "settings", label: "Settings", icon: "options", iconOutline: "options-outline" },
  ] as const;

  const pillContent = (
    <>
      <Animated.View style={[styles.indicator, animatedIndicatorStyle]} />

      {routes.map((route, index) => {
        const isFocused = activeIndex === index;

        const onPress = () => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          onTabPress(index);
        };

        const iconName: any = isFocused ? route.icon : route.iconOutline;

        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityLabel={route.label}
            accessibilityState={isFocused ? { selected: true } : {}}
            onPress={onPress}
            style={styles.tab}
          >
            <AnimatedIcon
              name={iconName}
              size={22}
              color={isFocused ? theme.accent : theme.textSecondary}
              isFocused={isFocused}
            />
          </Pressable>
        );
      })}
    </>
  );

  return (
    <Animated.View
      style={[styles.container, containerAnimatedStyle]}
      pointerEvents="box-none"
    >
      {Platform.OS === "ios" ? (
        <BlurView
          intensity={70}
          tint={resolvedMode === "dark" ? "dark" : "light"}
          style={styles.pill}
        >
          {pillContent}
        </BlurView>
      ) : (
        <View style={styles.pill}>{pillContent}</View>
      )}
    </Animated.View>
  );
}

function AnimatedIcon({ name, size, color, isFocused }: any) {
  const animatedIconStyle = useAnimatedStyle(() => ({
    transform: [
      {
        scale: withSpring(isFocused ? 1.12 : 1, {
          damping: 20,
          stiffness: 280,
          mass: 0.75,
        }),
      },
    ],
  }));

  return (
    <Animated.View
      style={[
        animatedIconStyle,
        {
          width: 24,
          height: 24,
          alignItems: "center",
          justifyContent: "center",
        },
      ]}
    >
      <Ionicons name={name} size={size} color={color} />
    </Animated.View>
  );
}

const createStyles = (theme: Theme, isDark: boolean, bottomOffset: number) =>
  StyleSheet.create({
    container: {
      position: "absolute",
      bottom: bottomOffset,
      left: 0,
      right: 0,
      alignItems: "center",
      justifyContent: "center",
      zIndex: 100,
      elevation: 100,
    },
    pill: {
      flexDirection: "row",
      backgroundColor:
        Platform.OS === "web"
          ? isDark
            ? "rgba(28, 28, 30, 0.82)"
            : "rgba(255, 255, 255, 0.82)"
          : theme.surface,
      borderRadius: 980,
      padding: PILL_PADDING,
      borderWidth: 1,
      borderColor: theme.border,
      alignItems: "center",
      justifyContent: "center",
      overflow: "hidden",
      ...(Platform.OS === "web"
        ? ({
            backdropFilter: "blur(20px) saturate(180%)",
            WebkitBackdropFilter: "blur(20px) saturate(180%)",
            boxShadow: isDark
              ? "0 8px 28px rgba(0, 0, 0, 0.45)"
              : "0 8px 24px rgba(0, 0, 0, 0.08)",
          } as any)
        : {
            shadowColor: "#000000",
            shadowOffset: { width: 0, height: 6 },
            shadowOpacity: isDark ? 0.35 : 0.1,
            shadowRadius: 16,
            elevation: 8,
          }),
    },
    indicator: {
      position: "absolute",
      left: 0,
      width: TAB_WIDTH,
      height: 44,
      borderRadius: 980,
      backgroundColor: theme.accentSoft,
    },
    tab: {
      width: TAB_WIDTH,
      height: 44,
      borderRadius: 980,
      alignItems: "center",
      justifyContent: "center",
      marginHorizontal: TAB_MARGIN_X,
    },
  });
