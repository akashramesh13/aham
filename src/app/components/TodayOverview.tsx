import { JournalService } from "@/backend/services/JournalService";
import { JournalEntry } from "@/types/journal";
import { Task } from "@/types/tasks";
import { Theme } from "@/types/theme";
import { fontStyle } from "@/styles/typography";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  AppState,
  AppStateStatus,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Animated, {
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { router, useLocalSearchParams } from "expo-router";

import useTheme from "../hooks/useTheme";
import GratitudeCard from "./GratitudeCard";
import HoursOfSleepCard from "./HoursOfSleepCard";
import MoodCard from "./MoodCard";
import TasksCard from "./TasksCard";

/** Return YYYY-MM-DD in the device's local timezone (not UTC). */
const getLocalDateString = (d: Date = new Date()): string => {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
};

const getToday = () => getLocalDateString();

const emptyEntry = (date: string): JournalEntry => ({
  date,
  mood: null,
  gratitude: [""],
  hoursOfSleep: 0,
});

const emptyTasks = (date: string): Task[] => [
  {
    date,
    title: "",
    completed: false,
    createdAt: Date.now(),
  },
];

/** Parse YYYY-MM-DD as local (not UTC) by splitting manually. */
const parseLocalDate = (date: string): Date => {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(y, m - 1, d);
};

const formatWeekday = (date: string) =>
  parseLocalDate(date).toLocaleDateString(undefined, {
    weekday: "long",
  });

const formatDate = (date: string) =>
  parseLocalDate(date).toLocaleDateString(undefined, {
    day: "numeric",
    month: "long",
  });

export default function TodayOverview({
  isEditingPast,
  setIsEditingPast,
}: {
  isEditingPast?: boolean;
  setIsEditingPast?: (v: boolean) => void;
} = {}) {
  const { theme } = useTheme();
  const styles = createStyles(theme);

  const today = getToday();
  const { date } = useLocalSearchParams<{ date?: string }>();

  const isSaving = useRef(false);

  const [selectedDate, setSelectedDate] = useState(date ?? today);

  useEffect(() => {
    if (date && date !== selectedDate) {
      setSelectedDate(date);
    }
  }, [date]);

  const [dirty, setDirty] = useState(false);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved">("idle");
  const [loadingDay, setLoadingDay] = useState(false);
  const [entry, setEntry] = useState<JournalEntry>(emptyEntry(today));
  const [tasks, setTasks] = useState<Task[]>(emptyTasks(today));
  const [carriedOverTasks, setCarriedOverTasks] = useState<Task[]>([]);

  const contentOpacity = useSharedValue(1);
  const contentTranslateY = useSharedValue(0);
  const contentAnimatedStyle = useAnimatedStyle(() => ({
    opacity: contentOpacity.value,
    transform: [{ translateY: contentTranslateY.value }],
  }));

  // Track gentle daily reflection completeness (mood, sleep > 0, gratitude, tasks)
  const { completedSteps, totalSteps } = useMemo(() => {
    let done = 0;
    if (entry.mood !== null) done += 1;
    if ((entry.hoursOfSleep ?? 0) > 0) done += 1;
    if (entry.gratitude.some((g) => g.trim().length > 0)) done += 1;
    if (tasks.some((t) => t.title.trim().length > 0)) done += 1;
    return { completedSteps: done, totalSteps: 4 };
  }, [entry, tasks]);

  const progressRatio = useSharedValue(0);
  useEffect(() => {
    progressRatio.value = withSpring(completedSteps / totalSteps, {
      damping: 20,
      stiffness: 180,
    });
  }, [completedSteps, totalSteps, progressRatio]);

  const progressBarStyle = useAnimatedStyle(() => ({
    width: `${Math.round(progressRatio.value * 100)}%`,
  }));

  const handleSave = async () => {
    if (!dirty || isSaving.current) return;

    isSaving.current = true;
    setSaveState("saving");

    try {
      await JournalService.save(
        {
          ...entry,
          date: selectedDate,
        },
        tasks.map((task) => ({
          ...task,
          date: selectedDate,
        }))
      );

      setDirty(false);
      setSaveState("saved");
    } catch (e) {
      console.error(e);
      setSaveState("idle");

      Alert.alert(
        "Couldn't save",
        "Something went wrong while saving your journal."
      );
    } finally {
      isSaving.current = false;
    }
  };

  const loadDay = async (targetDate: string) => {
    contentOpacity.value = withTiming(0.25, { duration: 110 });
    contentTranslateY.value = withTiming(6, { duration: 110 });
    setLoadingDay(true);

    const data = await JournalService.load(targetDate);

    setEntry(data.entry);
    setTasks(data.tasks);
    setCarriedOverTasks([]);

    setDirty(false);
    setSaveState("idle");
    setLoadingDay(false);
    contentOpacity.value = withTiming(1, { duration: 240 });
    contentTranslateY.value = withSpring(0, { damping: 20, stiffness: 240 });
  };

  useEffect(() => {
    loadDay(selectedDate);
  }, [selectedDate]);

  useEffect(() => {
    if (!dirty || loadingDay) return;

    const timer = setTimeout(handleSave, 400);
    return () => clearTimeout(timer);
  }, [dirty, loadingDay, entry, tasks]);

  useEffect(() => {
    const subscription = AppState.addEventListener(
      "change",
      async (state: AppStateStatus) => {
        if (state !== "active") {
          await handleSave();
        }
      }
    );

    return () => subscription.remove();
  }, [dirty, entry, tasks, selectedDate]);

  const [localIsEditingPast, setLocalIsEditingPast] = useState(false);
  const actualIsEditingPast = isEditingPast ?? localIsEditingPast;
  const actualSetIsEditingPast = setIsEditingPast ?? setLocalIsEditingPast;

  const isReadOnly = selectedDate !== today && !actualIsEditingPast;

  const goToToday = async () => {
    if (selectedDate === today) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await handleSave();

    setSelectedDate(today);
    router.setParams({ date: today });
    actualSetIsEditingPast(false);
  };

  const changeDay = async (offset: number) => {
    if (offset > 0 && selectedDate >= today) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await handleSave();

    const next = parseLocalDate(selectedDate);
    next.setDate(next.getDate() + offset);
    const nextDate = getLocalDateString(next);

    if (nextDate > today) return;

    setSelectedDate(nextDate);
    router.setParams({ date: nextDate });
    actualSetIsEditingPast(false);
  };

  useEffect(() => {
    actualSetIsEditingPast(false);
  }, [selectedDate]);

  const progressMessage =
    completedSteps === totalSteps
      ? "Today's check-in complete"
      : completedSteps === 0
        ? "Start a quiet daily check-in"
        : `${completedSteps} of ${totalSteps} check-ins logged`;

  return (
    <View>
      <View style={styles.header}>
        <View style={styles.left}>
          <Pressable
            onPress={() => changeDay(-1)}
            accessibilityLabel="Previous day"
            style={({ pressed }) => [
              styles.iconButton,
              pressed && styles.pressed,
            ]}
          >
            <Ionicons name="chevron-back" size={20} color={theme.text} />
          </Pressable>
        </View>

        <Pressable
          style={({ pressed }) => [styles.center, pressed && styles.pressed]}
          onPress={() =>
            router.push({
              pathname: "/",
              params: { tab: "calendar", selectedDate },
            })
          }
          accessibilityLabel="Open calendar"
        >
          <View style={styles.statusRow}>
            <Text style={styles.title}>Journal</Text>
            {saveState !== "idle" && (
              <View style={styles.saveBadge}>
                <Ionicons
                  name={saveState === "saving" ? "sync" : "checkmark-circle"}
                  size={12}
                  color={saveState === "saved" ? theme.success : theme.textMuted}
                />
                <Text style={styles.saveBadgeText}>
                  {saveState === "saving" ? "Saving" : "Saved"}
                </Text>
              </View>
            )}
          </View>

          <Text style={styles.weekday}>
            {selectedDate === today ? "Today" : formatWeekday(selectedDate)}
          </Text>

          <Text style={styles.date}>{formatDate(selectedDate)}</Text>
        </Pressable>

        <View style={styles.right}>
          <Pressable
            onPress={() => changeDay(1)}
            accessibilityLabel="Next day"
            style={({ pressed }) => [
              styles.iconButton,
              selectedDate === today && styles.iconButtonDisabled,
              pressed && selectedDate !== today && styles.pressed,
            ]}
            disabled={selectedDate === today}
          >
            <Ionicons
              name="chevron-forward"
              size={20}
              color={selectedDate === today ? theme.textMuted : theme.text}
            />
          </Pressable>
        </View>
      </View>

      {/* Gentle Daily Progress Indicator */}
      <View style={styles.progressContainer}>
        <View style={styles.progressHeader}>
          <Text style={styles.progressLabel}>{progressMessage}</Text>
          {completedSteps === totalSteps && (
            <Ionicons name="checkmark-circle" size={15} color={theme.success} />
          )}
        </View>
        <View style={styles.progressTrack}>
          <Animated.View style={[styles.progressFill, progressBarStyle]} />
        </View>
      </View>

      {selectedDate !== today && (
        <View style={styles.pillsContainer}>
          <Pressable
            onPress={goToToday}
            style={({ pressed }) => [
              styles.todayPill,
              pressed && styles.pressed,
            ]}
          >
            <Ionicons name="today-outline" size={14} color={theme.accent} />
            <Text style={styles.todayPillText}>Back to Today</Text>
          </Pressable>

          {isReadOnly && (
            <Pressable
              onPress={() => actualSetIsEditingPast(true)}
              style={({ pressed }) => [
                styles.editPill,
                pressed && styles.pressed,
              ]}
            >
              <Ionicons name="pencil" size={14} color={theme.text} />
              <Text style={styles.editPillText}>Unlock to Edit</Text>
            </Pressable>
          )}
        </View>
      )}

      <Animated.View
        pointerEvents={isReadOnly ? "none" : "auto"}
        style={[{ opacity: isReadOnly ? 0.72 : 1 }, contentAnimatedStyle]}
      >
        <Text style={styles.sectionTitle}>Daily Check-in</Text>

        <Animated.View entering={FadeInDown.delay(40).duration(320)}>
          <View style={styles.topRow}>
            <View style={styles.gridCol}>
              <MoodCard
                value={entry.mood}
                onChange={(mood) => {
                  setDirty(true);
                  setEntry((prev) => ({
                    ...prev,
                    mood,
                  }));
                }}
              />
            </View>

            <View style={styles.gridCol}>
              <HoursOfSleepCard
                value={entry.hoursOfSleep}
                onChange={(hoursOfSleep) => {
                  setDirty(true);
                  setEntry((prev) => ({
                    ...prev,
                    hoursOfSleep,
                  }));
                }}
              />
            </View>
          </View>
        </Animated.View>

        <Text style={styles.sectionTitle}>Reflection</Text>

        <Animated.View entering={FadeInDown.delay(100).duration(320)}>
          <GratitudeCard
            gratitude={entry.gratitude}
            onChange={(gratitude) => {
              setDirty(true);
              setEntry((prev) => ({
                ...prev,
                gratitude: gratitude ?? [""],
              }));
            }}
          />
        </Animated.View>

        <Text style={styles.sectionTitle}>Tasks</Text>

        <Animated.View entering={FadeInDown.delay(150).duration(320)}>
          <TasksCard
            todayTasks={tasks}
            onTodayTasksChange={(nextTasks) => {
              setDirty(true);
              setTasks(nextTasks);
            }}
            carriedOverTasks={carriedOverTasks}
            onCarriedOverTasksChange={setCarriedOverTasks}
          />
        </Animated.View>
      </Animated.View>
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    header: {
      marginTop: 14,
      marginBottom: 12,
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 4,
    },
    left: {
      width: 56,
      alignItems: "flex-start",
    },
    center: {
      flex: 1,
      alignItems: "center",
    },
    right: {
      width: 56,
      alignItems: "flex-end",
    },
    statusRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
    },
    saveBadge: {
      flexDirection: "row",
      alignItems: "center",
      gap: 3,
      paddingHorizontal: 8,
      paddingVertical: 2,
      borderRadius: 980,
      backgroundColor: theme.surface,
      borderWidth: 1,
      borderColor: theme.border,
    },
    saveBadgeText: {
      ...fontStyle("medium"),
      fontSize: 11,
      color: theme.textSecondary,
    },
    iconButton: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: theme.surface,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: theme.border,
    },
    iconButtonDisabled: {
      opacity: 0.35,
    },
    pressed: {
      opacity: 0.72,
      transform: [{ scale: 0.96 }],
    },
    progressContainer: {
      marginTop: 4,
      marginBottom: 8,
      paddingHorizontal: 4,
    },
    progressHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 5,
      marginBottom: 6,
    },
    progressLabel: {
      ...fontStyle("medium"),
      fontSize: 12.5,
      color: theme.textSecondary,
    },
    progressTrack: {
      height: 4,
      borderRadius: 980,
      backgroundColor: theme.surface2,
      overflow: "hidden",
      maxWidth: 220,
      width: "100%",
      alignSelf: "center",
    },
    progressFill: {
      height: "100%",
      borderRadius: 980,
      backgroundColor: theme.accent,
    },
    pillsContainer: {
      flexDirection: "row",
      justifyContent: "center",
      gap: 10,
      marginTop: 8,
      marginBottom: 8,
    },
    todayPill: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      backgroundColor: theme.accentSoft,
      paddingHorizontal: 14,
      paddingVertical: 7,
      borderRadius: 980,
    },
    todayPillText: {
      color: theme.accent,
      ...fontStyle("semibold"),
      fontSize: 13,
    },
    editPill: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      backgroundColor: theme.surface,
      borderWidth: 1,
      borderColor: theme.border,
      paddingHorizontal: 14,
      paddingVertical: 7,
      borderRadius: 980,
    },
    editPillText: {
      color: theme.text,
      ...fontStyle("semibold"),
      fontSize: 13,
    },
    title: {
      color: theme.textMuted,
      ...fontStyle("semibold"),
      fontSize: 12,
      textTransform: "uppercase",
      letterSpacing: 1.4,
    },
    weekday: {
      marginTop: 3,
      color: theme.text,
      ...fontStyle("bold", true),
      fontSize: 32,
      letterSpacing: -0.7,
    },
    date: {
      marginTop: 2,
      color: theme.textSecondary,
      ...fontStyle("medium"),
      fontSize: 15,
    },
    sectionTitle: {
      color: theme.text,
      ...fontStyle("semibold", true),
      fontSize: 20,
      marginTop: 24,
      marginBottom: 12,
      marginLeft: 4,
      letterSpacing: -0.4,
    },
    topRow: {
      flexDirection: "column",
      gap: 14,
    },
    gridCol: {
      flex: 1,
    },
  });
