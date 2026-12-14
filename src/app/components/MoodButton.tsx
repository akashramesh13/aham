import { MoodButtonProps } from "@/types/moodButton";
import { Theme } from "@/types/theme";
import { fontStyle } from "@/styles/typography";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useEffect } from "react";
import { Pressable, StyleSheet, Text } from "react-native";
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import useTheme from "../hooks/useTheme";

export default function MoodButton({
  mood,
  selected,
  onPress,
}: MoodButtonProps) {
  const { theme, resolvedMode } = useTheme();
  const isDark = resolvedMode === "dark";
  const styles = createStyles(theme);

  const activeBorder = isDark
    ? "rgba(10, 132, 255, 0.35)"
    : "rgba(0, 113, 227, 0.3)";

  const pressScale = useSharedValue(1);
  const selectScale = useSharedValue(1);
  const selectProgress = useSharedValue(selected ? 1 : 0);

  useEffect(() => {
    selectProgress.value = withTiming(selected ? 1 : 0, { duration: 180 });
    if (selected) {
      selectScale.value = withSequence(
        withSpring(1.12, { damping: 14, stiffness: 320 }),
        withSpring(1, { damping: 16, stiffness: 260 })
      );
    }
  }, [selected, selectProgress, selectScale]);

  const iconAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pressScale.value * selectScale.value }],
  }));

  const pillAnimatedStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      selectProgress.value,
      [0, 1],
      ["transparent", theme.accentSoft]
    ),
    borderColor: interpolateColor(
      selectProgress.value,
      [0, 1],
      ["transparent", activeBorder]
    ),
  }));

  const handlePressIn = () => {
    pressScale.value = withSpring(0.92, { damping: 16, stiffness: 360 });
  };

  const handlePressOut = () => {
    pressScale.value = withSpring(1, { damping: 14, stiffness: 280 });
  };

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPress();
  };

  return (
    <Pressable
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      onPress={handlePress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={`Mood: ${mood.label}`}
      style={styles.pressable}
    >
      <Animated.View style={[styles.button, pillAnimatedStyle]}>
        <Animated.View style={[styles.iconContainer, iconAnimatedStyle]}>
          <Ionicons
            name={mood.icon}
            size={30}
            color={selected ? theme.accent : theme.textSecondary}
          />
        </Animated.View>
        <Text style={[styles.label, selected && styles.labelSelected]}>
          {mood.label}
        </Text>
      </Animated.View>
    </Pressable>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    pressable: {
      flex: 1,
    },
    button: {
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 12,
      paddingHorizontal: 8,
      borderRadius: 16,
      borderWidth: 1,
    },
    iconContainer: {
      marginBottom: 6,
    },
    label: {
      ...fontStyle("medium"),
      fontSize: 12.5,
      textTransform: "capitalize",
      color: theme.textSecondary,
    },
    labelSelected: {
      ...fontStyle("semibold"),
      color: theme.accent,
    },
  });
