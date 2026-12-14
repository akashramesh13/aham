import { StyleSheet, View, ViewProps } from "react-native";
import useTheme from "../hooks/useTheme";
import { Theme } from "@/types/theme";

interface GlassCardProps extends ViewProps {
  intensity?: number;
}

export default function GlassCard({
  children,
  style,
  intensity: _intensity,
  ...rest
}: GlassCardProps) {
  const { theme } = useTheme();
  const styles = createStyles(theme);

  return (
    <View style={[styles.card, style]} {...rest}>
      {children}
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    card: {
      overflow: "hidden",
      borderRadius: 20,
      borderWidth: 1,
      borderColor: theme.border,
      paddingHorizontal: 18,
      paddingVertical: 18,
      backgroundColor: theme.surface,
    },
  });
