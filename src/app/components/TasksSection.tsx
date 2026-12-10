import { Task } from "@/types/tasks";
import { Theme } from "@/types/theme";
import { fontStyle } from "@/styles/typography";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRef } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import Animated, { FadeIn, LinearTransition } from "react-native-reanimated";
import useTheme from "../hooks/useTheme";
import CustomChecklist from "./CustomChecklist";

type TasksSectionProps = {
  title: string;
  value: Task[];
  onChange: (tasks: Task[]) => void;
  allowAdd?: boolean;
};

const createEmptyTask = (): Task => {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return {
    date: `${yyyy}-${mm}-${dd}`,
    title: "",
    completed: false,
    createdAt: Date.now(),
  };
};

const TasksSection = ({
  title,
  value,
  onChange,
  allowAdd = false,
}: TasksSectionProps) => {
  const { theme } = useTheme();
  const styles = createStyles(theme);
  const inputRefs = useRef<(TextInput | null)[]>([]);

  return (
    <View style={styles.section}>
      <Text style={styles.subTitle}>{title}</Text>

      <View style={styles.container}>
        {value.map((task, index) => (
          <Animated.View
            key={task.id ?? `${task.createdAt}-${index}`}
            entering={FadeIn.duration(200)}
            layout={LinearTransition.springify().damping(20).stiffness(240)}
            style={styles.row}
          >
            <CustomChecklist
              ref={(ref) => {
                inputRefs.current[index] = ref;
              }}
              checked={task.completed}
              value={task.title}
              placeholder={allowAdd ? "Write a small intention or task…" : ""}
              returnKeyType={
                allowAdd && index === value.length - 1 ? "next" : "done"
              }
              onToggle={() => {
                const next = [...value];
                next[index] = {
                  ...task,
                  completed: !task.completed,
                };
                onChange(next);
              }}
              onSubmitEditing={() => {
                if (
                  allowAdd &&
                  index === value.length - 1 &&
                  task.title.trim() !== ""
                ) {
                  onChange([...value, createEmptyTask()]);

                  requestAnimationFrame(() => {
                    inputRefs.current[index + 1]?.focus();
                  });
                }
              }}
              onValueChange={(text) => {
                const next = [...value];
                next[index] = {
                  ...task,
                  title: text,
                };
                onChange(next);
              }}
            />

            {value.length > 1 && (
              <Pressable
                hitSlop={8}
                accessibilityLabel="Remove task"
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  onChange(value.filter((_, i) => i !== index));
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

        {allowAdd && (
          <Pressable
            style={({ pressed }) => [styles.addButton, pressed && styles.pressed]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              if (
                value.length > 0 &&
                value[value.length - 1].title.trim() === ""
              ) {
                inputRefs.current[value.length - 1]?.focus();
                return;
              }
              onChange([...value, createEmptyTask()]);
              requestAnimationFrame(() => {
                inputRefs.current[value.length]?.focus();
              });
            }}
          >
            <Ionicons name="add-circle-outline" size={18} color={theme.accent} />
            <Text style={styles.addButtonText}>Add task</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
};

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    section: {
      marginTop: 4,
    },

    subTitle: {
      color: theme.textMuted,
      ...fontStyle("medium"),
      fontSize: 13,
      marginBottom: 10,
    },

    container: {
      gap: 4,
    },

    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      marginBottom: 8,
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

export default TasksSection;
