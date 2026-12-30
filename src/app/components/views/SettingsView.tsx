import { Theme, ThemeMode } from "@/types/theme";
import { fontStyle } from "@/styles/typography";
import { Feather, Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import DateTimePicker from "@react-native-community/datetimepicker";
import Constants from "expo-constants";
import {
  documentDirectory,
  EncodingType,
  writeAsStringAsync,
} from "expo-file-system/legacy";
import * as Haptics from "expo-haptics";
import * as Sharing from "expo-sharing";
import { useEffect, useRef, useState } from "react";
import {
  Alert,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { DailyJournal, JournalService } from "@/backend/services/JournalService";
import { NotificationService } from "@/backend/services/NotificationService";
import AmbientBackground from "../AmbientBackground";
import AppHeader from "../AppHeader";
import CustomSwitch from "../CustomSwitch";
import GlassCard from "../GlassCard";
import useTheme from "../../hooks/useTheme";

const THEME_SEGMENTS: { value: ThemeMode; label: string }[] = [
  { value: "system", label: "Auto" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

type IconName = React.ComponentProps<typeof Ionicons>["name"];

function SettingBadge({
  icon,
  color,
}: {
  icon: IconName;
  color: string;
}) {
  return (
    <View style={[badgeStyles.box, { backgroundColor: color }]}>
      <Ionicons name={icon} size={16} color="#FFFFFF" />
    </View>
  );
}

const badgeStyles = StyleSheet.create({
  box: {
    width: 28,
    height: 28,
    borderRadius: 7,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
});

function downloadDailyReminderICS(hour: number, minute: number) {
  if (Platform.OS !== "web" || typeof document === "undefined") return;

  const pad = (n: number) => String(n).padStart(2, "0");
  const now = new Date();
  const y = now.getFullYear();
  const m = pad(now.getMonth() + 1);
  const d = pad(now.getDate());
  const dtStart = `${y}${m}${d}T${pad(hour)}${pad(minute)}00`;

  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Aham//Daily Reflection Reminder//EN",
    "BEGIN:VEVENT",
    "UID:aham-daily-reflection@aham.akashramesh.in",
    `DTSTART:${dtStart}`,
    "DURATION:PT5M",
    "RRULE:FREQ=DAILY",
    "SUMMARY:Time to reflect in Aham",
    "DESCRIPTION:Take a quiet moment to check in and log your day.",
    "BEGIN:VALARM",
    "TRIGGER:-PT0M",
    "ACTION:DISPLAY",
    "DESCRIPTION:Time to reflect in Aham",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");

  const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "aham-daily-reminder.ics";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function formatJournalAsMarkdown(rawJson: string): string {
  const parsed = JSON.parse(rawJson) as Record<string, DailyJournal>;
  const dates = Object.keys(parsed).sort((a, b) => b.localeCompare(a));
  if (dates.length === 0) {
    return "# Aham Journal Export\n\nNo journal entries recorded.\n";
  }

  const lines: string[] = ["# Aham Journal Export", ""];
  for (const date of dates) {
    const { entry, tasks } = parsed[date];
    lines.push(`## ${date}`);
    if (entry.mood) lines.push(`- **Mood:** ${entry.mood}`);
    if ((entry.hoursOfSleep ?? 0) > 0) {
      lines.push(`- **Sleep:** ${entry.hoursOfSleep} hrs`);
    }
    const reflections = entry.gratitude.map((g) => g.trim()).filter(Boolean);
    if (reflections.length > 0) {
      lines.push("", "### Reflection");
      reflections.forEach((item) => lines.push(`- ${item}`));
    }
    const validTasks = tasks.filter((t) => t.title.trim().length > 0);
    if (validTasks.length > 0) {
      lines.push("", "### Tasks");
      validTasks.forEach((t) =>
        lines.push(`- [${t.completed ? "x" : " "}] ${t.title.trim()}`)
      );
    }
    lines.push("");
  }
  return lines.join("\n");
}

export default function Settings() {
  const { mode, resolvedMode, setTheme, theme } = useTheme();
  const insets = useSafeAreaInsets();
  const bottomClearance = Math.max(insets.bottom, 16) + 68;
  const styles = createStyles(theme, bottomClearance);

  const [isExporting, setIsExporting] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [isUpdatingReminder, setIsUpdatingReminder] = useState(false);
  const [reminderTime, setReminderTime] = useState(() => {
    const d = new Date();
    d.setHours(20, 0, 0, 0);
    return d;
  });
  const [showPicker, setShowPicker] = useState(false);
  const [showLaunchAlways, setShowLaunchAlways] = useState(false);

  const scheduleDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const appVersion = Constants.expoConfig?.version ?? "1.0.0";

  useEffect(() => {
    const loadSettings = async () => {
      if (Platform.OS !== "web") {
        const enabled = await NotificationService.isReminderEnabled();
        setReminderEnabled(enabled);

        const { hour, minute } = await NotificationService.getReminderTime();
        const d = new Date();
        d.setHours(hour, minute, 0, 0);
        setReminderTime(d);
      }

      const launchSetting = await AsyncStorage.getItem("showLaunchAlways");
      setShowLaunchAlways(launchSetting === "true");
    };

    loadSettings();

    return () => {
      if (scheduleDebounceRef.current) {
        clearTimeout(scheduleDebounceRef.current);
      }
    };
  }, []);

  const toggleLaunchAlways = async (val: boolean) => {
    setShowLaunchAlways(val);
    await AsyncStorage.setItem("showLaunchAlways", String(val));

    if (val) {
      await AsyncStorage.removeItem("hasSeenLaunch");
    } else {
      await AsyncStorage.setItem("hasSeenLaunch", "true");
    }
  };

  const toggleReminder = async (val: boolean) => {
    if (isUpdatingReminder) return;
    setIsUpdatingReminder(true);
    setReminderEnabled(val);

    try {
      await NotificationService.setReminderEnabled(val);

      if (val) {
        const granted = await NotificationService.requestPermissionsAsync();

        if (!granted) {
          Alert.alert(
            "Permission Required",
            "Please enable notifications in your device settings."
          );
          setReminderEnabled(false);
          await NotificationService.setReminderEnabled(false);
          return;
        }

        await NotificationService.scheduleDailyReminder(
          reminderTime.getHours(),
          reminderTime.getMinutes()
        );
      } else {
        if (scheduleDebounceRef.current) {
          clearTimeout(scheduleDebounceRef.current);
        }
        await NotificationService.cancelReminders();
      }
    } finally {
      setIsUpdatingReminder(false);
    }
  };

  const onChangeTime = async (event: any, selectedDate?: Date) => {
    if (Platform.OS === "android") {
      setShowPicker(false);
      if (event?.type === "dismissed") {
        return;
      }
    }

    if (!selectedDate) return;

    setReminderTime(selectedDate);

    const h = selectedDate.getHours();
    const m = selectedDate.getMinutes();

    await NotificationService.setReminderTime(h, m);

    if (reminderEnabled) {
      if (scheduleDebounceRef.current) {
        clearTimeout(scheduleDebounceRef.current);
      }
      scheduleDebounceRef.current = setTimeout(() => {
        NotificationService.scheduleDailyReminder(h, m);
      }, 450);
    }
  };

  const handleExport = async (format: "json" | "md") => {
    setExportModalOpen(false);
    try {
      setIsExporting(true);
      const rawJson = await JournalService.exportAllData();
      const payload =
        format === "md" ? formatJournalAsMarkdown(rawJson) : rawJson;
      const mimeType =
        format === "md" ? "text/markdown;charset=utf-8" : "application/json";
      const ext = format === "md" ? "md" : "json";

      if (Platform.OS === "web") {
        const blob = new Blob([payload], { type: mimeType });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `aham_export_${new Date().toISOString().slice(0, 10)}.${ext}`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      } else {
        const fileUri = `${documentDirectory}aham_export.${ext}`;
        await writeAsStringAsync(fileUri, payload, {
          encoding: EncodingType.UTF8,
        });
        await Sharing.shareAsync(fileUri);
      }
    } catch (e) {
      console.error("Export failed:", e);
      Alert.alert(
        "Export Failed",
        "There was an error generating your backup."
      );
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <AmbientBackground />

      <ScrollView
        showsVerticalScrollIndicator={false}
        showsHorizontalScrollIndicator={false}
        style={styles.scrollViewport}
        contentContainerStyle={styles.content}
      >
        <View style={styles.inner}>
          <AppHeader title="Settings" />

          {/* APPEARANCE */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>APPEARANCE</Text>
            <GlassCard style={styles.groupedCard}>
              <View style={styles.row}>
                <SettingBadge icon="contrast-outline" color="#5856D6" />
                <View style={styles.labelGroup}>
                  <Text style={styles.label}>Theme</Text>
                </View>
                <View style={styles.segmentedControl}>
                  {THEME_SEGMENTS.map((segment) => {
                    const active = mode === segment.value;
                    return (
                      <Pressable
                        key={segment.value}
                        accessibilityLabel={segment.label}
                        onPress={() => {
                          if (!active) {
                            Haptics.selectionAsync();
                            setTheme(segment.value);
                          }
                        }}
                        style={[
                          styles.segmentItem,
                          active && styles.segmentItemActive,
                        ]}
                        accessibilityRole="button"
                        accessibilityState={{ selected: active }}
                      >
                        <Feather
                          name={segment.value === "system" ? "monitor" : segment.value === "light" ? "sun" : "moon"}
                          size={20}
                          color={active ? theme.text : theme.textSecondary}
                        />
                        <Text
                          style={[
                            styles.segmentText,
                            active && styles.segmentTextActive,
                          ]}
                        >
                          {segment.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={styles.insetDivider} />

              <View style={styles.row}>
                <SettingBadge icon="sparkles-outline" color={theme.accent} />
                <View style={styles.labelGroup}>
                  <Text style={styles.label}>Intro Animation</Text>
                  <Text style={styles.subLabel}>
                    Play opening mark on launch
                  </Text>
                </View>
                <CustomSwitch
                  value={showLaunchAlways}
                  onValueChange={toggleLaunchAlways}
                />
              </View>
            </GlassCard>
          </View>

          {/* REMINDERS */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>REMINDERS</Text>
            <GlassCard style={styles.groupedCard}>
              {Platform.OS === "web" ? (
                <Pressable
                  onPress={() => downloadDailyReminderICS(20, 0)}
                  style={({ pressed }) => [styles.row, pressed && styles.pressed]}
                  accessibilityRole="button"
                  accessibilityLabel="Download daily calendar reminder"
                >
                  <SettingBadge icon="notifications-outline" color="#FF9500" />
                  <View style={styles.labelGroup}>
                    <Text style={styles.label}>Daily Reminder</Text>
                    <Text style={styles.subLabel}>
                      Download 8:00 PM calendar event
                    </Text>
                  </View>
                  <View style={styles.trailing}>
                    <Text style={styles.mutedValue}>.ics</Text>
                    <Ionicons
                      name="chevron-forward"
                      size={16}
                      color={theme.textMuted}
                    />
                  </View>
                </Pressable>
              ) : (
                <>
                  <View style={styles.row}>
                    <SettingBadge icon="notifications-outline" color="#FF9500" />
                    <View style={styles.labelGroup}>
                      <Text style={styles.label}>Daily Reminder</Text>
                      <Text style={styles.subLabel}>
                        One gentle evening check-in
                      </Text>
                    </View>
                    <CustomSwitch
                      value={reminderEnabled}
                      onValueChange={toggleReminder}
                      disabled={isUpdatingReminder}
                    />
                  </View>

                  {reminderEnabled && (
                    <>
                      <View style={styles.insetDivider} />
                      <View style={styles.row}>
                        <SettingBadge icon="time-outline" color={theme.accent} />
                        <View style={styles.labelGroup}>
                          <Text style={styles.label}>Reminder Time</Text>
                        </View>

                        {Platform.OS === "ios" ? (
                          <DateTimePicker
                            value={reminderTime}
                            mode="time"
                            display="default"
                            onChange={onChangeTime}
                            themeVariant={
                              resolvedMode === "dark" ? "dark" : "light"
                            }
                          />
                        ) : (
                          <Pressable
                            onPress={() => setShowPicker(true)}
                            style={({ pressed }) => [
                              styles.timeButton,
                              pressed && { opacity: 0.75 },
                            ]}
                          >
                            <Text style={styles.timeText}>
                              {reminderTime.toLocaleTimeString([], {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </Text>
                          </Pressable>
                        )}

                        {Platform.OS === "android" && showPicker && (
                          <DateTimePicker
                            value={reminderTime}
                            mode="time"
                            is24Hour={false}
                            display="default"
                            onChange={onChangeTime}
                          />
                        )}
                      </View>
                    </>
                  )}
                </>
              )}
            </GlassCard>
          </View>

          {/* DATA & PRIVACY */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>DATA & PRIVACY</Text>
            <GlassCard style={styles.groupedCard}>
              <View style={styles.row}>
                <SettingBadge icon="lock-closed" color="#34C759" />
                <View style={styles.labelGroup}>
                  <Text style={styles.label}>Local Storage</Text>
                  <Text style={styles.subLabel}>
                    Stored exclusively in on-device SQLite
                  </Text>
                </View>
                <Text style={styles.mutedValue}>On-Device</Text>
              </View>

              <View style={styles.insetDivider} />

              <View style={styles.row}>
                <SettingBadge icon="shield-checkmark" color="#30B0C7" />
                <View style={styles.labelGroup}>
                  <Text style={styles.label}>Offline Guarantee</Text>
                  <Text style={styles.subLabel}>
                    Zero network permissions. Nothing ever leaves this device.
                  </Text>
                </View>
              </View>

              <View style={styles.insetDivider} />

              <Pressable
                onPress={() => setExportModalOpen(true)}
                disabled={isExporting}
                style={({ pressed }) => [styles.row, pressed && styles.pressed]}
                accessibilityRole="button"
                accessibilityLabel="Export journal entries"
              >
                <SettingBadge icon="share-outline" color="#5856D6" />
                <View style={styles.labelGroup}>
                  <Text style={styles.label}>Export Journal</Text>
                  <Text style={styles.subLabel}>
                    Save entries as JSON or Markdown
                  </Text>
                </View>
                <View style={styles.trailing}>
                  <Text style={styles.mutedValue}>
                    {isExporting ? "Preparing…" : "Backup"}
                  </Text>
                  <Ionicons
                    name="chevron-forward"
                    size={16}
                    color={theme.textMuted}
                  />
                </View>
              </Pressable>
            </GlassCard>
          </View>

          {/* ABOUT */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>ABOUT</Text>
            <GlassCard style={styles.groupedCard}>
              <View style={styles.row}>
                <SettingBadge icon="information-circle" color="#8E8E93" />
                <View style={styles.labelGroup}>
                  <Text style={styles.label}>Version</Text>
                </View>
                <Text style={[styles.mutedValue, styles.tabularNums]}>
                  {appVersion}
                </Text>
              </View>
            </GlassCard>
          </View>

          <Text style={styles.footerNote}>Aham · Private. Simple. Offline.</Text>
        </View>
      </ScrollView>

      <Modal
        visible={exportModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setExportModalOpen(false)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setExportModalOpen(false)}
        >
          <Pressable
            style={styles.modalSheet}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={styles.modalCard}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Export Journal</Text>
                <Text style={styles.modalSubtitle}>
                  Choose a format for your local backup
                </Text>
              </View>
              <View style={styles.modalDivider} />
              <Pressable
                onPress={() => handleExport("json")}
                style={({ pressed }) => [
                  styles.modalAction,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.modalActionText}>Export as JSON</Text>
              </Pressable>
              <View style={styles.modalDivider} />
              <Pressable
                onPress={() => handleExport("md")}
                style={({ pressed }) => [
                  styles.modalAction,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.modalActionText}>Export as Markdown</Text>
              </Pressable>
            </View>

            <Pressable
              onPress={() => setExportModalOpen(false)}
              style={({ pressed }) => [
                styles.modalCancel,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.modalCancelText}>Cancel</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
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

    content: {
      paddingHorizontal: 16,
      paddingTop: 8,
      paddingBottom: 20,
      alignItems: "center",
    },

    inner: {
      width: "100%",
      maxWidth: 680,
    },

    section: {
      marginTop: 24,
    },

    sectionTitle: {
      color: theme.textMuted,
      ...fontStyle("semibold"),
      fontSize: 12.5,
      textTransform: "uppercase",
      letterSpacing: 0.7,
      marginBottom: 8,
      marginLeft: 12,
    },

    groupedCard: {
      paddingVertical: 0,
      paddingHorizontal: 0,
    },

    row: {
      minHeight: 52,
      paddingHorizontal: 16,
      paddingVertical: 11,
      flexDirection: "row",
      alignItems: "center",
      gap: 14,
    },

    insetDivider: {
      height: 1,
      backgroundColor: theme.border,
      marginLeft: 58,
    },

    labelGroup: {
      flex: 1,
      minWidth: 0,
    },

    label: {
      color: theme.text,
      ...fontStyle("medium"),
      fontSize: 16,
    },

    subLabel: {
      marginTop: 2,
      color: theme.textSecondary,
      ...fontStyle("regular"),
      fontSize: 13,
      lineHeight: 18,
    },

    mutedValue: {
      color: theme.textMuted,
      ...fontStyle("regular"),
      fontSize: 14.5,
      textAlign: "right",
      flexShrink: 0,
    },

    tabularNums: {
      fontVariant: ["tabular-nums"],
    },

    trailing: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      flexShrink: 0,
    },

    segmentedControl: {
      flexDirection: "row",
      backgroundColor: theme.surface2,
      borderRadius: 10,
      padding: 3,
      borderWidth: 1,
      borderColor: theme.border,
      flexShrink: 0,
    },

    segmentItem: {
      minWidth: 48,
      gap: 3,
      paddingHorizontal: 4,
      paddingVertical: 5,
      borderRadius: 7,
      minHeight: 48,
      justifyContent: "center",
      alignItems: "center",
    },

    segmentItemActive: {
      backgroundColor: theme.surfaceElevated,
    },

    segmentText: {
      ...fontStyle("medium"),
      fontSize: 13,
      color: theme.textSecondary,
    },

    segmentTextActive: {
      ...fontStyle("semibold"),
      color: theme.text,
    },

    timeButton: {
      backgroundColor: theme.accentSoft,
      paddingHorizontal: 14,
      paddingVertical: 7,
      borderRadius: 980,
      flexShrink: 0,
    },

    timeText: {
      color: theme.accent,
      ...fontStyle("semibold"),
      fontVariant: ["tabular-nums"],
      fontSize: 15,
    },

    footerNote: {
      marginTop: 28,
      textAlign: "center",
      color: theme.textMuted,
      ...fontStyle("regular"),
      fontSize: 12.5,
      letterSpacing: 0.2,
    },

    pressed: {
      opacity: 0.7,
    },

    modalBackdrop: {
      flex: 1,
      backgroundColor: "rgba(0, 0, 0, 0.4)",
      justifyContent: "center",
      alignItems: "center",
      padding: 20,
    },

    modalSheet: {
      width: "100%",
      maxWidth: 340,
      alignItems: "stretch",
    },

    modalHeader: {
      paddingHorizontal: 16,
      paddingVertical: 14,
    },

    modalTitle: {
      color: theme.text,
      ...fontStyle("semibold", true),
      fontSize: 16,
      textAlign: "center",
      marginBottom: 3,
    },

    modalSubtitle: {
      color: theme.textSecondary,
      ...fontStyle("regular"),
      fontSize: 13,
      textAlign: "center",
    },

    modalCard: {
      backgroundColor: theme.surfaceElevated,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: theme.border,
      overflow: "hidden",
    },

    modalAction: {
      minHeight: 50,
      justifyContent: "center",
      alignItems: "center",
    },

    modalActionText: {
      color: theme.accent,
      ...fontStyle("medium"),
      fontSize: 16,
    },

    modalDivider: {
      height: 1,
      backgroundColor: theme.border,
    },

    modalCancel: {
      marginTop: 10,
      minHeight: 50,
      backgroundColor: theme.surfaceElevated,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: theme.border,
      justifyContent: "center",
      alignItems: "center",
    },

    modalCancelText: {
      color: theme.text,
      ...fontStyle("semibold"),
      fontSize: 16,
    },
  });
