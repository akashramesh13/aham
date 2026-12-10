import { Platform, StyleSheet, View, ViewProps } from "react-native";
import useTheme from "../hooks/useTheme";
import { Theme } from "@/types/theme";

interface GlassCardProps extends ViewProps {
  intensity?: number;
}

export default function GlassCard({
  children,
  style,
  intensity,
  ...rest
}: GlassCardProps) {
  const { theme, resolvedMode } = useTheme();
  const styles = createStyles(theme, resolvedMode === "dark");

  return (
    <View style={[styles.card, style]} {...rest}>
      {children}
    </View>
  );
}

const createStyles = (theme: Theme, isDark: boolean) =>
  StyleSheet.create({
    card: {
      overflow: "hidden",
      borderRadius: 20,
      borderWidth: 1,
      borderColor: theme.border,
      padding: 18,
      backgroundColor: theme.surface,
      ...(Platform.OS === "web"
        ? ({
            boxShadow: isDark
              ? "0 4px 20px rgba(0, 0, 0, 0.3)"
              : "0 1px 4px rgba(0, 0, 0, 0.04)",
          } as any)
        : !isDark
          ? {
              shadowColor: "#000000",
              shadowOffset: { width: 0, height: 1 },
              shadowOpacity: 0.04,
              shadowRadius: 8,
              elevation: 1,
            }
          : {}),
    },
  });
