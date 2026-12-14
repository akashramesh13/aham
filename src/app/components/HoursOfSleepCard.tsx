import { HoursOfSleepCardProps } from "@/types/hoursOfSleep";
import { Theme } from "@/types/theme";
import { fontStyle } from "@/styles/typography";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useState } from "react";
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

function formatHours(val: number | null): string {
  if (val == null) return "";
  return Number.isInteger(val) ? String(val) : val.toFixed(1);
}

const HoursOfSleepCard = ({ value, onChange }: HoursOfSleepCardProps) => {
  const { theme, resolvedMode } = useTheme();
  const isDark = resolvedMode === "dark";
  const styles = createStyles(theme, isDark);
  const [trailingDotFor, setTrailingDotFor] = useState<number | null>(null);

  const displayHours =
    value != null && trailingDotFor === value && Number.isInteger(value)
      ? `${value}.`
      : formatHours(value);

  const handleChange = (text: string) => {
    const normalized = text.replace(",", ".").replace(/[^0-9.]/g, "");
    const parts = normalized.split(".");
    const cleaned =
      parts.length > 2 ? `${parts[0]}.${parts.slice(1).join("")}` : normalized;

    if (cleaned === "") {
      setTrailingDotFor(null);
      onChange(null);
      return;
    }

    if (cleaned === ".") {
      setTrailingDotFor(0);
      onChange(0);
      return;
    }

    const num = parseFloat(cleaned);
    if (!Number.isNaN(num) && num >= 0 && num <= 24) {
      const rounded = Math.round(num * 10) / 10;
      setTrailingDotFor(cleaned.endsWith(".") ? rounded : null);
      onChange(rounded);
    }
  };

  const adjust = (delta: number) => {
    const current = value ?? 0;
    const next = Math.round(Math.max(0, Math.min(24, current + delta)) * 10) / 10;
    if (next !== current) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    setTrailingDotFor(null);
    onChange(next);
  };

  const selectPreset = (hours: number) => {
    if (value !== hours) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    setTrailingDotFor(null);
    onChange(hours);
  };

  return (
    <GlassCard>
      <View style={styles.topRow}>
        <View style={styles.readoutGroup}>
          <TextInput
            style={[
              styles.input,
              Platform.OS === "web" ? ({ outlineStyle: "none" } as any) : null,
            ]}
            keyboardType="decimal-pad"
            value={displayHours}
            onChangeText={handleChange}
            placeholder="0"
            placeholderTextColor={theme.textMuted}
            selectionColor={theme.accent}
            maxLength={4}
            underlineColorAndroid="transparent"
            accessibilityLabel="Hours of sleep"
          />
          <Text style={styles.unit}>{value === 1 ? "hr" : "hrs"}</Text>
        </View>

        <View style={styles.steppers}>
          <Pressable
            onPress={() => adjust(-0.5)}
            accessibilityLabel="Decrease hours of sleep"
            style={({ pressed }) => [styles.stepperBtn, pressed && styles.pressed]}
          >
            <Ionicons name="remove" size={20} color={theme.text} />
          </Pressable>

          <View style={styles.stepperDivider} />

          <Pressable
            onPress={() => adjust(0.5)}
            accessibilityLabel="Increase hours of sleep"
            style={({ pressed }) => [styles.stepperBtn, pressed && styles.pressed]}
          >
            <Ionicons name="add" size={20} color={theme.text} />
          </Pressable>
        </View>
      </View>

      <View style={styles.presets}>
        {SLEEP_PRESETS.map((h) => {
          const active = value === h;
          return (
            <Pressable
              key={h}
              onPress={() => selectPreset(h)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              accessibilityLabel={`Set sleep to ${h} hours`}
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

const createStyles = (theme: Theme, isDark: boolean) =>
  StyleSheet.create({
    topRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 12,
    },

    readoutGroup: {
      flexDirection: "row",
      alignItems: "baseline",
      gap: 6,
      flexShrink: 1,
    },

    input: {
      color: theme.text,
      ...fontStyle("bold", true),
      fontVariant: ["tabular-nums"],
      fontSize: 32,
      lineHeight: 38,
      letterSpacing: -0.6,
      minWidth: 26,
      maxWidth: 78,
      padding: 0,
      textAlign: "left",
    },

    unit: {
      color: theme.textSecondary,
      ...fontStyle("medium"),
      fontSize: 17,
    },

    steppers: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: theme.surface2,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: theme.border,
      overflow: "hidden",
    },

    stepperBtn: {
      width: 44,
      height: 44,
      alignItems: "center",
      justifyContent: "center",
    },

    stepperDivider: {
      width: 1,
      height: 22,
      backgroundColor: theme.border,
    },

    presets: {
      flexDirection: "row",
      gap: 12,
      marginTop: 16,
    },

    presetChip: {
      flex: 1,
      minHeight: 44,
      borderRadius: 12,
      backgroundColor: theme.surface2,
      borderWidth: 1,
      borderColor: theme.border,
      alignItems: "center",
      justifyContent: "center",
    },

    presetChipActive: {
      backgroundColor: theme.accentSoft,
      borderColor: isDark
        ? "rgba(10, 132, 255, 0.35)"
        : "rgba(0, 113, 227, 0.3)",
    },

    presetText: {
      ...fontStyle("medium"),
      fontVariant: ["tabular-nums"],
      fontSize: 15,
      color: theme.text,
    },

    presetTextActive: {
      ...fontStyle("semibold"),
      color: theme.accent,
    },

    pressed: {
      opacity: 0.72,
      transform: [{ scale: 0.96 }],
    },
  });

export default HoursOfSleepCard;
