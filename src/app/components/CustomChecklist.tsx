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
    const { theme } = useTheme();
    const styles = createStyles(theme);

    const checkScale = useSharedValue(1);

    useEffect(() => {
      if (checked) {
        checkScale.value = withSequence(
          withSpring(1.2, { damping: 12, stiffness: 360 }),
          withSpring(1, { damping: 16, stiffness: 280 })
        );
      }
    }, [checked, checkScale]);

    const iconAnimatedStyle = useAnimatedStyle(() => ({
      transform: [{ scale: checkScale.value }],
    }));

    const isEmpty = value.trim().length === 0;
    const iconName = checked ? "checkmark-circle" : "ellipse-outline";
    const iconColor = checked ? theme.accent : theme.textMuted;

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
          hitSlop={8}
          style={isEmpty ? { opacity: 0.35 } : null}
        >
          <Animated.View style={iconAnimatedStyle}>
            <Ionicons name={iconName} size={23} color={iconColor} />
          </Animated.View>
        </Pressable>

        <CustomTextInput
          ref={ref}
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

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    container: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      width: "100%",
    },

    input: {
      flex: 1,
      minWidth: 0,
    },

    inputChecked: {
      opacity: 0.5,
      textDecorationLine: "line-through",
      color: theme.textSecondary,
    },
  });
