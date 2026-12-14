import { GratitudeCardProps } from "@/types/gratitudeCard";
import { Theme } from "@/types/theme";
import { fontStyle } from "@/styles/typography";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRef } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import Animated, { FadeIn, LinearTransition } from "react-native-reanimated";

import useTheme from "../hooks/useTheme";
import CustomTextInput from "./CustomTextInput";
import GlassCard from "./GlassCard";

const PROMPTS = [
  "What made today better?",
  "Who made you smile today?",
  "What went well today?",
  "One quiet win today?",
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
      {gratitude.map((item, index) => (
        <Animated.View
          key={index}
          entering={FadeIn.duration(200)}
          layout={LinearTransition.springify().damping(20).stiffness(240)}
        >
          <View style={styles.row}>
            <CustomTextInput
              ref={(ref) => {
                inputRefs.current[index] = ref;
              }}
              borderless
              multiline
              numberOfLines={2}
              blurOnSubmit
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
                hitSlop={10}
                accessibilityLabel="Remove entry"
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  const next = gratitude.filter((_, i) => i !== index);
                  onChange(next.length === 0 ? [""] : next);
                }}
              >
                <Ionicons
                  name="close-circle"
                  size={19}
                  color={theme.textMuted}
                />
              </Pressable>
            )}
          </View>

          <View style={styles.divider} />
        </Animated.View>
      ))}

      <Pressable
        style={({ pressed }) => [styles.addAction, pressed && styles.pressed]}
        onPress={addGratitude}
        accessibilityRole="button"
        accessibilityLabel="Add another reflection"
      >
        <Ionicons name="add" size={18} color={theme.accent} />
        <Text style={styles.addActionText}>Add another</Text>
      </Pressable>
    </GlassCard>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    card: {
      paddingVertical: 10,
      paddingHorizontal: 18,
    },

    row: {
      flexDirection: "row",
      alignItems: "flex-start",
      paddingVertical: 6,
      minHeight: 44,
    },

    input: {
      flex: 1,
      minWidth: 0,
      lineHeight: 23,
    },

    deleteButton: {
      marginLeft: 10,
      marginTop: 6,
      padding: 4,
    },

    divider: {
      height: 1,
      backgroundColor: theme.border,
    },

    addAction: {
      minHeight: 44,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "flex-start",
      gap: 6,
      paddingTop: 4,
    },

    addActionText: {
      color: theme.accent,
      ...fontStyle("medium"),
      fontSize: 15,
    },

    pressed: {
      opacity: 0.65,
    },
  });
