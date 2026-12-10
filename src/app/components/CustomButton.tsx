import { Theme } from "@/types/theme";
import { fontStyle } from "@/styles/typography";
import * as Haptics from "expo-haptics";
import { ActivityIndicator, Pressable, StyleSheet, Text } from "react-native";
import useTheme from "../hooks/useTheme";
import { CustomButtonProps } from "@/types/customButton";

export default function CustomButton({
  value,
  onPress,
  isLoading,
}: CustomButtonProps & { onPress?: () => void; isLoading?: boolean }) {
  const { theme } = useTheme();
  const styles = createStyles(theme);

  return (
    <Pressable
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.button,
        (pressed || isLoading) && styles.pressed,
      ]}
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress?.();
      }}
      disabled={isLoading}
    >
      {isLoading ? (
        <ActivityIndicator size="small" color="#FFFFFF" />
      ) : (
        <Text style={styles.text}>{value}</Text>
      )}
    </Pressable>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    button: {
      backgroundColor: theme.accent,
      paddingVertical: 13,
      paddingHorizontal: 20,
      borderRadius: 980,
      alignItems: "center",
      justifyContent: "center",
      minHeight: 46,
    },
    pressed: {
      opacity: 0.8,
      transform: [{ scale: 0.985 }],
    },
    text: {
      color: "#FFFFFF",
      fontSize: 16,
      ...fontStyle("semibold"),
    },
  });
