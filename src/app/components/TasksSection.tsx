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
  title?: string;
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
      {title ? <Text style={styles.subTitle}>{title}</Text> : null}

      <View style={styles.container}>
        {value.map((task, index) => (
          <Animated.View
            key={task.id ?? `${task.createdAt}-${index}`}
            entering={FadeIn.duration(200)}
            layout={LinearTransition.springify().damping(20).stiffness(240)}
          >
            <View style={styles.row}>
              <CustomChecklist
                ref={(ref) => {
                  inputRefs.current[index] = ref;
                }}
                checked={task.completed}
                value={task.title}
                placeholder={allowAdd ? "Add a small intention..." : ""}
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
                  style={styles.deleteButton}
                  hitSlop={10}
                  accessibilityLabel="Remove task"
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    onChange(value.filter((_, i) => i !== index));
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

            {(index < value.length - 1 || allowAdd) && (
              <View style={styles.insetDivider} />
            )}
          </Animated.View>
        ))}

        {allowAdd && (
          <Pressable
            style={({ pressed }) => [styles.addAction, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel="Add new intention"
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
            <Ionicons name="add" size={18} color={theme.accent} />
            <Text style={styles.addActionText}>New Intention</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
};

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    section: {
      width: "100%",
    },

    subTitle: {
      color: theme.textSecondary,
      ...fontStyle("semibold"),
      fontSize: 13,
      marginBottom: 6,
      textAlign: "left",
    },

    container: {
      width: "100%",
    },

    row: {
      flexDirection: "row",
      alignItems: "flex-start",
      paddingVertical: 6,
      minHeight: 44,
    },

    deleteButton: {
      marginLeft: 10,
      marginTop: 6,
      padding: 4,
    },

    insetDivider: {
      height: 1,
      backgroundColor: theme.border,
      marginLeft: 36,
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

export default TasksSection;
