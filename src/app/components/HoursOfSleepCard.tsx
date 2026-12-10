import { HoursOfSleepCardProps } from "@/types/hoursOfSleep";
import { Theme } from "@/types/theme";
import { fontStyle } from "@/styles/typography";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import useTheme from "../hooks/useTheme";
import GlassCard from "./GlassCard";

const SLEEP_PRESETS = [6, 7, 8, 9];

const HoursOfSleepCard = ({ value, onChange }: HoursOfSleepCardProps) => {
  const { theme } = useTheme();
  const styles = createStyles(theme);

  const handleChange = (text: string) => {
    const cleaned = text.replace(/[^0-9]/g, "");

    if (cleaned === "") {
      onChange(null);
      return;
    }

    const num = parseInt(cleaned, 10);

    if (num >= 0 && num <= 24) {
      onChange(num);
    }
  };

  const adjust = (delta: number) => {
    const current = value ?? 0;
    const next = Math.max(0, Math.min(24, current + delta));
    if (next !== current) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    onChange(next);
  };

  const selectPreset = (hours: number) => {
    if (value !== hours) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    onChange(hours);
  };

  return (
    <GlassCard>
      <Text style={styles.title}>Sleep</Text>

      <View style={styles.content}>
        <Pressable
          onPress={() => adjust(-1)}
          accessibilityLabel="Decrease hours of sleep"
          style={({ pressed }) => [styles.button, pressed && styles.pressed]}
        >
          <Ionicons name="remove" size={18} color={theme.accent} />
        </Pressable>

        <View style={styles.center}>
          <TextInput
            style={[
              styles.input,
              Platform.OS === "web" ? ({ outlineStyle: "none" } as any) : null,
            ]}
            keyboardType="numeric"
            value={value == null ? "" : String(value)}
            onChangeText={handleChange}
            placeholder="0"
            placeholderTextColor={theme.textMuted}
            selectionColor={theme.accent}
            maxLength={2}
            underlineColorAndroid="transparent"
            accessibilityLabel="Hours of sleep"
          />

          <Text style={styles.unit}>{value === 1 ? "hour" : "hours"}</Text>
        </View>

        <Pressable
          onPress={() => adjust(1)}
          accessibilityLabel="Increase hours of sleep"
          style={({ pressed }) => [styles.button, pressed && styles.pressed]}
        >
          <Ionicons name="add" size={18} color={theme.accent} />
        </Pressable>
      </View>

      <View style={styles.presets}>
        {SLEEP_PRESETS.map((h) => {
          const active = value === h;
          return (
            <Pressable
              key={h}
              onPress={() => selectPreset(h)}
              style={({ pressed }) => [
                styles.presetChip,
                active && styles.presetChipActive,
                pressed && styles.pressed,
              ]}
            >
              <Text
                style={[
                  styles.presetText,
                  active && styles.presetTextActive,
                ]}
              >
                {h}h
              </Text>
            </Pressable>
          );
        })}
      </View>
    </GlassCard>
  );
};

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    title: {
      color: theme.textSecondary,
      ...fontStyle("semibold"),
      fontSize: 12,
      textTransform: "uppercase",
      letterSpacing: 1,
      textAlign: "center",
      marginBottom: 18,
    },

    content: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingHorizontal: 8,
    },

    center: {
      alignItems: "center",
      flex: 1,
    },

    input: {
      color: theme.text,
      ...fontStyle("bold", true),
      fontVariant: ["tabular-nums"],
      fontSize: 38,
      letterSpacing: -0.8,
      textAlign: "center",
      minWidth: 56,
      padding: 0,
    },

    unit: {
      marginTop: 2,
      color: theme.textSecondary,
      ...fontStyle("medium"),
      fontSize: 13.5,
    },

    button: {
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: theme.accentSoft,
      alignItems: "center",
      justifyContent: "center",
    },

    presets: {
      flexDirection: "row",
      justifyContent: "center",
      gap: 8,
      marginTop: 18,
    },

    presetChip: {
      paddingHorizontal: 14,
      paddingVertical: 6,
      borderRadius: 980,
      backgroundColor: theme.surface2,
      borderWidth: 1,
      borderColor: "transparent",
    },

    presetChipActive: {
      backgroundColor: theme.accentSoft,
      borderColor: theme.accent + "45",
    },

    presetText: {
      ...fontStyle("medium"),
      fontVariant: ["tabular-nums"],
      fontSize: 13,
      color: theme.textSecondary,
    },

    presetTextActive: {
      ...fontStyle("semibold"),
      color: theme.accent,
    },

    pressed: {
      opacity: 0.72,
      transform: [{ scale: 0.95 }],
    },
  });

export default HoursOfSleepCard;
