import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { DailyJournal, JournalService } from "@/backend/services/JournalService";
import { moods } from "@/constants/mood";
import { Theme } from "@/types/theme";
import { fontStyle } from "@/styles/typography";
import AmbientBackground from "../AmbientBackground";
import AppHeader from "../AppHeader";
import GlassCard from "../GlassCard";
import MonthYearPicker from "../MonthYearPicker";
import useTheme from "../../hooks/useTheme";

const WEEKDAYS = ["S", "M", "T", "W", "T", "F", "S"];

const getLocalDateString = (d: Date = new Date()): string => {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
};

const parseLocalDate = (date: string): Date => {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(y, m - 1, d);
};

const formatMonthTitle = (monthStr: string) =>
  parseLocalDate(`${monthStr.slice(0, 7)}-01`).toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  });

const formatSelectedDayHeader = (date: string) =>
  parseLocalDate(date).toLocaleDateString(undefined, {
    day: "numeric",
    month: "long",
  });

const formatHoursLabel = (hours: number) =>
  Number.isInteger(hours) ? `${hours}` : hours.toFixed(1);

function hasMeaningfulEntry(dayData: DailyJournal | null): boolean {
  if (!dayData) return false;
  const { entry, tasks } = dayData;
  return (
    entry.mood !== null ||
    (entry.hoursOfSleep ?? 0) > 0 ||
    entry.gratitude.some((g) => g.trim().length > 0) ||
    tasks.some((t) => t.title.trim().length > 0)
  );
}

export default function CalendarScreen() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const bottomClearance = Math.max(insets.bottom, 16) + 68;
  const styles = createStyles(theme, bottomClearance);
  const params = useLocalSearchParams<{ date?: string; selectedDate?: string }>();
  const initialDate = params.date ?? params.selectedDate;

  const today = getLocalDateString();
  const currentMonthKey = today.slice(0, 7);

  const [entryDates, setEntryDates] = useState<Set<string>>(new Set());
  const [isPickerVisible, setIsPickerVisible] = useState(false);
  const [viewedMonth, setViewedMonth] = useState(
    (initialDate || today).slice(0, 7)
  );
  const [selectedDate, setSelectedDate] = useState<string>(initialDate || today);
  const [daySummary, setDaySummary] = useState<DailyJournal | null>(null);
  const incomingParam = params.date ?? params.selectedDate;
  const [prevIncoming, setPrevIncoming] = useState<string | undefined>(incomingParam);

  if (incomingParam && incomingParam !== prevIncoming) {
    setPrevIncoming(incomingParam);
    setSelectedDate(incomingParam);
    setViewedMonth(incomingParam.slice(0, 7));
  }

  useFocusEffect(
    useCallback(() => {
      JournalService.getAllDates().then((dates) => {
        setEntryDates(new Set(dates));
      });
    }, [])
  );

  useEffect(() => {
    let cancelled = false;
    JournalService.load(selectedDate).then((data) => {
      if (!cancelled) {
        setDaySummary(data);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [selectedDate]);

  const calendarCells = useMemo(() => {
    const [yearStr, monthStr] = viewedMonth.split("-");
    const year = Number(yearStr);
    const monthIndex = Number(monthStr) - 1;
    const firstWeekday = new Date(year, monthIndex, 1).getDay();
    const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();

    const cells: { key: string; day: number | null; dateStr: string | null }[] = [];
    for (let i = 0; i < firstWeekday; i++) {
      cells.push({ key: `pad-start-${i}`, day: null, dateStr: null });
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const mm = String(monthIndex + 1).padStart(2, "0");
      const dd = String(day).padStart(2, "0");
      const dateStr = `${year}-${mm}-${dd}`;
      cells.push({ key: dateStr, day, dateStr });
    }
    while (cells.length % 7 !== 0) {
      cells.push({ key: `pad-end-${cells.length}`, day: null, dateStr: null });
    }
    return cells;
  }, [viewedMonth]);

  const weeks = useMemo(() => {
    const rows: typeof calendarCells[] = [];
    for (let i = 0; i < calendarCells.length; i += 7) {
      rows.push(calendarCells.slice(i, i + 7));
    }
    return rows;
  }, [calendarCells]);

  const shiftMonth = (delta: number) => {
    const [year, month] = viewedMonth.split("-").map(Number);
    const next = new Date(year, month - 1 + delta, 1);
    const nextMonthKey = `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, "0")}`;
    if (nextMonthKey > currentMonthKey) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setViewedMonth(nextMonthKey);
  };

  const jumpToToday = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setViewedMonth(currentMonthKey);
    setSelectedDate(today);
  };

  const openSelectedDayInJournal = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push({
      pathname: "/",
      params: { tab: "home", date: selectedDate },
    });
  };

  const isViewingCurrentMonth = viewedMonth === currentMonthKey;
  const canGoNextMonth = viewedMonth < currentMonthKey;
  const hasEntry = hasMeaningfulEntry(daySummary);

  const selectedMoodMeta = daySummary?.entry.mood
    ? moods.find((m) => m.label === daySummary.entry.mood)
    : null;
  const nonEmptyGratitude = daySummary?.entry.gratitude.find(
    (g) => g.trim().length > 0
  );
  const realTasks =
    daySummary?.tasks.filter((t) => t.title.trim().length > 0) ?? [];
  const completedTasks = realTasks.filter((t) => t.completed).length;

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <AmbientBackground />

      <ScrollView
        showsVerticalScrollIndicator={false}
        style={styles.scrollViewport}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.inner}>
          <AppHeader title="Calendar" />

          <View style={styles.monthBar}>
            <Pressable
              onPress={() => setIsPickerVisible(true)}
              style={({ pressed }) => [
                styles.monthTrigger,
                pressed && styles.pressed,
              ]}
              accessibilityLabel="Select month and year"
            >
              <Text style={styles.monthTitle}>{formatMonthTitle(viewedMonth)}</Text>
              <Ionicons name="chevron-down" size={16} color={theme.accent} />
            </Pressable>

            <View style={styles.monthActions}>
              {!isViewingCurrentMonth && (
                <Pressable
                  onPress={jumpToToday}
                  style={({ pressed }) => [
                    styles.todayPill,
                    pressed && styles.pressed,
                  ]}
                  accessibilityLabel="Jump to today"
                >
                  <Text style={styles.todayPillText}>Today</Text>
                </Pressable>
              )}

              <Pressable
                onPress={() => shiftMonth(-1)}
                style={({ pressed }) => [
                  styles.navCircle,
                  pressed && styles.pressed,
                ]}
                accessibilityLabel="Previous month"
              >
                <Ionicons name="chevron-back" size={18} color={theme.text} />
              </Pressable>

              <Pressable
                onPress={() => shiftMonth(1)}
                disabled={!canGoNextMonth}
                style={({ pressed }) => [
                  styles.navCircle,
                  !canGoNextMonth && styles.navCircleDisabled,
                  pressed && canGoNextMonth && styles.pressed,
                ]}
                accessibilityLabel="Next month"
              >
                <Ionicons
                  name="chevron-forward"
                  size={18}
                  color={canGoNextMonth ? theme.text : theme.textMuted}
                />
              </Pressable>
            </View>
          </View>

          <GlassCard style={styles.calendarCard}>
            <View style={styles.weekdayRow}>
              {WEEKDAYS.map((day, idx) => (
                <View key={`${day}-${idx}`} style={styles.cellSlot}>
                  <Text style={styles.weekdayText}>{day}</Text>
                </View>
              ))}
            </View>

            {weeks.map((week, rowIdx) => (
              <View key={`week-${rowIdx}`} style={styles.weekRow}>
                {week.map((cell) => {
                  if (!cell.dateStr || cell.day == null) {
                    return <View key={cell.key} style={styles.cellSlot} />;
                  }

                  const isFuture = cell.dateStr > today;
                  const isSelected = cell.dateStr === selectedDate;
                  const isTodayCell = cell.dateStr === today;
                  const hasSavedEntry = entryDates.has(cell.dateStr);

                  return (
                    <Pressable
                      key={cell.key}
                      disabled={isFuture}
                      onPress={() => {
                        Haptics.selectionAsync();
                        setSelectedDate(cell.dateStr!);
                      }}
                      style={styles.cellSlot}
                      accessibilityRole="button"
                      accessibilityState={{ selected: isSelected, disabled: isFuture }}
                      accessibilityLabel={formatSelectedDayHeader(cell.dateStr)}
                    >
                      <View
                        style={[
                          styles.dayCircle,
                          isSelected && styles.dayCircleSelected,
                        ]}
                      >
                        <Text
                          style={[
                            styles.dayText,
                            isTodayCell && !isSelected && styles.dayTextToday,
                            isSelected && styles.dayTextSelected,
                            isFuture && styles.dayTextDisabled,
                          ]}
                        >
                          {cell.day}
                        </Text>
                      </View>
                      <View
                        style={[
                          styles.entryDot,
                          hasSavedEntry
                            ? { backgroundColor: theme.accent }
                            : styles.entryDotHidden,
                        ]}
                      />
                    </Pressable>
                  );
                })}
              </View>
            ))}
          </GlassCard>

          <Text style={styles.summaryHeader}>
            {formatSelectedDayHeader(selectedDate)}
          </Text>

          {hasEntry && daySummary ? (
            <Pressable
              onPress={openSelectedDayInJournal}
              style={({ pressed }) => [pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel={`Open ${formatSelectedDayHeader(selectedDate)} in Journal`}
            >
              <GlassCard style={styles.summaryCard}>
                <View style={styles.summaryTopRow}>
                  <View style={styles.metricsRow}>
                    {selectedMoodMeta && (
                      <View style={styles.metricItem}>
                        <Ionicons
                          name={selectedMoodMeta.icon}
                          size={16}
                          color={theme.accent}
                        />
                        <Text style={styles.metricText}>
                          {selectedMoodMeta.display}
                        </Text>
                      </View>
                    )}

                    {(daySummary.entry.hoursOfSleep ?? 0) > 0 && (
                      <View style={styles.metricItem}>
                        <Ionicons
                          name="moon-outline"
                          size={15}
                          color={theme.accent}
                        />
                        <Text style={styles.metricText}>
                          {formatHoursLabel(daySummary.entry.hoursOfSleep!)} hrs
                        </Text>
                      </View>
                    )}

                    {realTasks.length > 0 && (
                      <View style={styles.metricItem}>
                        <Ionicons
                          name="checkmark-circle-outline"
                          size={15}
                          color={theme.accent}
                        />
                        <Text style={styles.metricText}>
                          {completedTasks}/{realTasks.length} tasks
                        </Text>
                      </View>
                    )}
                  </View>

                  <Ionicons
                    name="chevron-forward"
                    size={18}
                    color={theme.textMuted}
                  />
                </View>

                {nonEmptyGratitude && (
                  <Text style={styles.reflectionSnippet} numberOfLines={2}>
                    {nonEmptyGratitude.trim()}
                  </Text>
                )}
              </GlassCard>
            </Pressable>
          ) : (
            <Pressable
              disabled={selectedDate > today}
              onPress={openSelectedDayInJournal}
              style={({ pressed }) => [pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel={`Log entry for ${formatSelectedDayHeader(selectedDate)}`}
            >
              <GlassCard style={styles.emptyCard}>
                <Text style={styles.emptyTitle}>No Entry</Text>
                <Text style={styles.emptySubtitle}>
                  Nothing logged for this day
                </Text>
              </GlassCard>
            </Pressable>
          )}
        </View>
      </ScrollView>

      <MonthYearPicker
        visible={isPickerVisible}
        onClose={() => setIsPickerVisible(false)}
        currentDate={`${viewedMonth}-01`}
        onSelect={(date) => {
          setViewedMonth(date.slice(0, 7));
        }}
      />
    </SafeAreaView>
  );
}

const createStyles = (theme: Theme, bottomClearance: number) =>
  StyleSheet.create({
    scrollViewport: {
      marginBottom: Platform.OS === "web"
        ? ("calc(80px + env(safe-area-inset-bottom))" as any)
        : bottomClearance,
    },
    container: {
      flex: 1,
      backgroundColor: theme.background,
    },
    scrollContent: {
      paddingHorizontal: 16,
      paddingTop: 8,
      paddingBottom: 20,
      alignItems: "center",
    },
    inner: {
      width: "100%",
      maxWidth: 680,
    },
    monthBar: {
      marginTop: 20,
      marginBottom: 12,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    monthTrigger: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      minHeight: 36,
    },
    monthTitle: {
      color: theme.text,
      ...fontStyle("semibold", true),
      fontSize: 19,
      letterSpacing: -0.3,
    },
    monthActions: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
    },
    todayPill: {
      paddingHorizontal: 12,
      height: 34,
      borderRadius: 980,
      backgroundColor: theme.accentSoft,
      alignItems: "center",
      justifyContent: "center",
    },
    todayPillText: {
      color: theme.accent,
      ...fontStyle("semibold"),
      fontSize: 13,
    },
    navCircle: {
      width: 34,
      height: 34,
      borderRadius: 17,
      backgroundColor: theme.surface,
      borderWidth: 1,
      borderColor: theme.border,
      alignItems: "center",
      justifyContent: "center",
    },
    navCircleDisabled: {
      opacity: 0.35,
    },
    calendarCard: {
      paddingHorizontal: 12,
      paddingVertical: 14,
    },
    weekdayRow: {
      flexDirection: "row",
      marginBottom: 8,
    },
    weekRow: {
      flexDirection: "row",
      marginVertical: 2,
    },
    cellSlot: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      minHeight: 44,
    },
    weekdayText: {
      color: theme.textMuted,
      ...fontStyle("semibold"),
      fontSize: 12,
      letterSpacing: 0.4,
    },
    dayCircle: {
      width: 38,
      height: 38,
      borderRadius: 19,
      alignItems: "center",
      justifyContent: "center",
    },
    dayCircleSelected: {
      backgroundColor: theme.accent,
    },
    dayText: {
      color: theme.text,
      ...fontStyle("medium"),
      fontVariant: ["tabular-nums"],
      fontSize: 16,
    },
    dayTextToday: {
      color: theme.accent,
      ...fontStyle("bold"),
    },
    dayTextSelected: {
      color: "#FFFFFF",
      ...fontStyle("semibold"),
    },
    dayTextDisabled: {
      opacity: 0.3,
    },
    entryDot: {
      width: 4,
      height: 4,
      borderRadius: 2,
      marginTop: 2,
    },
    entryDotHidden: {
      backgroundColor: "transparent",
    },
    summaryHeader: {
      marginTop: 24,
      marginBottom: 10,
      marginLeft: 2,
      color: theme.text,
      ...fontStyle("bold", true),
      fontSize: 21,
      letterSpacing: -0.4,
    },
    summaryCard: {
      paddingHorizontal: 18,
      paddingVertical: 16,
    },
    summaryTopRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 12,
    },
    metricsRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      alignItems: "center",
      gap: 14,
      flex: 1,
    },
    metricItem: {
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
    },
    metricText: {
      color: theme.text,
      ...fontStyle("medium"),
      fontVariant: ["tabular-nums"],
      fontSize: 14.5,
    },
    reflectionSnippet: {
      marginTop: 10,
      color: theme.textSecondary,
      ...fontStyle("regular"),
      fontSize: 15,
      lineHeight: 22,
    },
    emptyCard: {
      paddingHorizontal: 18,
      paddingVertical: 18,
    },
    emptyTitle: {
      color: theme.textMuted,
      ...fontStyle("semibold"),
      fontSize: 16,
    },
    emptySubtitle: {
      marginTop: 4,
      color: theme.textSecondary,
      ...fontStyle("regular"),
      fontSize: 14,
    },
    pressed: {
      opacity: 0.7,
    },
  });
