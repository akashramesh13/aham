import { GratitudeCardProps } from "@/types/gratitudeCard";
import { Theme } from "@/types/theme";
import { fontStyle } from "@/styles/typography";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRef } from "react";
import { Pressable, StyleSheet, Text, TextInput } from "react-native";
import Animated, { FadeIn, LinearTransition } from "react-native-reanimated";

import useTheme from "../hooks/useTheme";
import CustomTextInput from "./CustomTextInput";
import GlassCard from "./GlassCard";

const PROMPTS = [
  "A small moment that made today better…",
  "Someone you appreciated today…",
  "Something peaceful you noticed…",
  "A quiet win from today…",
];

export default function GratitudeCard({
  gratitude,
  onChange,
}: GratitudeCardProps) {
  const { theme } = useTheme();
  const styles = createStyles(theme);

  const inputRefs = useRef<(TextInput | null)[]>([]);

  const addGratitude = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    // Don't create multiple empty rows.
    if (gratitude.at(-1)?.trim() === "") {
      inputRefs.current[gratitude.length - 1]?.focus();
      return;
    }

    onChange([...gratitude, ""]);

    requestAnimationFrame(() => {
      inputRefs.current[gratitude.length]?.focus();
    });
  };

  return (
    <GlassCard style={styles.card}>
      <Text style={styles.title}>Gratitude</Text>

      {gratitude.map((item, index) => (
        <Animated.View
          key={index}
          entering={FadeIn.duration(200)}
          layout={LinearTransition.springify().damping(20).stiffness(240)}
          style={styles.row}
        >
          <CustomTextInput
            ref={(ref) => {
              inputRefs.current[index] = ref;
            }}
            style={styles.input}
            value={item}
            placeholder={PROMPTS[index % PROMPTS.length]}
            onChangeText={(text) => {
              const next = [...gratitude];
              next[index] = text;
              onChange(next);
            }}
            returnKeyType={index === gratitude.length - 1 ? "done" : "next"}
            onSubmitEditing={() => {
              if (index < gratitude.length - 1) {
                inputRefs.current[index + 1]?.focus();
              } else if (item.trim() !== "") {
                addGratitude();
              }
            }}
          />

          {gratitude.length > 1 && (
            <Pressable
              style={styles.deleteButton}
              hitSlop={8}
              accessibilityLabel="Remove entry"
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                const next = gratitude.filter((_, i) => i !== index);
                onChange(next.length === 0 ? [""] : next);
              }}
            >
              <Ionicons
                name="close-circle"
                size={20}
                color={theme.textMuted}
              />
            </Pressable>
          )}
        </Animated.View>
      ))}

      <Pressable
        style={({ pressed }) => [styles.addButton, pressed && styles.pressed]}
        onPress={addGratitude}
      >
        <Ionicons name="add-circle-outline" size={18} color={theme.accent} />
        <Text style={styles.addButtonText}>Add another</Text>
      </Pressable>
    </GlassCard>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    card: {
      marginBottom: 16,
    },

    title: {
      color: theme.textSecondary,
      ...fontStyle("semibold"),
      fontSize: 12,
      textTransform: "uppercase",
      letterSpacing: 1,
      textAlign: "center",
      marginBottom: 16,
    },

    row: {
      flexDirection: "row",
      alignItems: "center",
      marginBottom: 10,
    },

    input: {
      flex: 1,
    },

    deleteButton: {
      marginLeft: 10,
      padding: 4,
    },

    addButton: {
      marginTop: 10,
      alignSelf: "center",
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: 16,
      paddingVertical: 8,
      borderRadius: 980,
      backgroundColor: theme.accentSoft,
    },

    addButtonText: {
      marginLeft: 6,
      color: theme.accent,
      ...fontStyle("semibold"),
      fontSize: 14,
    },

    pressed: {
      opacity: 0.72,
      transform: [{ scale: 0.97 }],
    },
  });
