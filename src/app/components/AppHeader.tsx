import { Theme } from "@/types/theme";
import { fontStyle } from "@/styles/typography";
import { Ionicons } from "@expo/vector-icons";
import { useEffect } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";
import useTheme from "../hooks/useTheme";
import { AppHeaderProps } from "@/types/appHeader";

const AppHeader = ({ title, saveState = "idle" }: AppHeaderProps) => {
  const { theme } = useTheme();
  const styles = createStyles(theme);
  const badgeOpacity = useSharedValue(0);

  useEffect(() => {
    if (saveState === "saving") {
      badgeOpacity.value = withTiming(0.85, { duration: 150 });
    } else if (saveState === "saved") {
      badgeOpacity.value = withDelay(1800, withTiming(0, { duration: 500 }));
    } else {
      badgeOpacity.value = withTiming(0, { duration: 180 });
    }
  }, [saveState, badgeOpacity]);

  const statusAnimatedStyle = useAnimatedStyle(() => ({
    opacity: badgeOpacity.value,
  }));

  return (
    <View style={styles.wrapper}>
      <View style={styles.header}>
        <Text style={styles.title}>{title ?? "अहम्"}</Text>

        {saveState !== "idle" && (
          <Animated.View style={[styles.saveStatus, statusAnimatedStyle]}>
            <Ionicons
              name={saveState === "saving" ? "sync-outline" : "checkmark"}
              size={14}
              color={theme.textMuted}
            />
            <Text style={styles.saveStatusText}>
              {saveState === "saving" ? "Saving" : "Saved"}
            </Text>
          </Animated.View>
        )}
      </View>
      <View style={styles.lineStyle} />
    </View>
  );
};

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    wrapper: {
      paddingHorizontal: 4,
      marginTop: 12,
      marginBottom: 4,
    },
    header: {
      flexDirection: "row",
      alignItems: "baseline",
      justifyContent: "space-between",
      paddingBottom: 12,
    },
    title: {
      color: theme.text,
      ...fontStyle("bold", true),
      fontSize: 32,
      letterSpacing: -0.6,
    },
    saveStatus: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
    },
    saveStatusText: {
      color: theme.textMuted,
      ...fontStyle("medium"),
      fontSize: 13,
    },
    lineStyle: {
      alignSelf: "stretch",
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: theme.border,
    },
  });

export default AppHeader;
