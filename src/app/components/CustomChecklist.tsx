import { CustomChecklistProps } from "@/types/customChecklist";
import { Theme } from "@/types/theme";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { forwardRef, useEffect } from "react";
import { Pressable, StyleSheet, TextInput, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
} from "react-native-reanimated";
import useTheme from "../hooks/useTheme";
import CustomTextInput from "./CustomTextInput";

const CustomChecklist = forwardRef<TextInput, CustomChecklistProps>(
  ({ checked, value, onToggle, onValueChange, ...props }, ref) => {
    const { theme, resolvedMode } = useTheme();
    const isDark = resolvedMode === "dark";
    const styles = createStyles(theme, isDark);

    const checkScale = useSharedValue(1);

    useEffect(() => {
      if (checked) {
        checkScale.value = withSequence(
          withSpring(1.18, { damping: 12, stiffness: 360 }),
          withSpring(1, { damping: 16, stiffness: 280 })
        );
      }
    }, [checked, checkScale]);

    const iconAnimatedStyle = useAnimatedStyle(() => ({
      transform: [{ scale: checkScale.value }],
    }));

    const isEmpty = value.trim().length === 0;

    return (
      <View style={styles.container}>
        <Pressable
          disabled={isEmpty}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            onToggle();
          }}
          accessibilityRole="checkbox"
          accessibilityState={{
            checked,
            disabled: isEmpty,
          }}
          hitSlop={11}
          style={[styles.checkboxTouch, isEmpty && { opacity: 0.4 }]}
        >
          <Animated.View
            style={[
              styles.checkboxCircle,
              checked && styles.checkboxCircleChecked,
              iconAnimatedStyle,
            ]}
          >
            {checked && <Ionicons name="checkmark" size={14} color="#FFFFFF" />}
          </Animated.View>
        </Pressable>

        <CustomTextInput
          ref={ref}
          borderless
          multiline
          blurOnSubmit
          style={[styles.input, checked && styles.inputChecked]}
          value={value}
          onChangeText={onValueChange}
          {...props}
        />
      </View>
    );
  }
);

CustomChecklist.displayName = "CustomChecklist";

export default CustomChecklist;

const createStyles = (theme: Theme, isDark: boolean) =>
  StyleSheet.create({
    container: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 12,
      flex: 1,
      minWidth: 0,
    },

    checkboxTouch: {
      width: 24,
      minHeight: 36,
      alignItems: "center",
      justifyContent: "flex-start",
      paddingTop: 7,
    },

    checkboxCircle: {
      width: 22,
      height: 22,
      borderRadius: 11,
      borderWidth: 1.5,
      borderColor: isDark ? "#48484A" : "#C7C7CC",
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: "transparent",
    },

    checkboxCircleChecked: {
      backgroundColor: theme.accent,
      borderColor: theme.accent,
    },

    input: {
      flex: 1,
      minWidth: 0,
      lineHeight: 22,
    },

    inputChecked: {
      opacity: 0.5,
      textDecorationLine: "line-through",
      color: theme.textSecondary,
    },
  });
