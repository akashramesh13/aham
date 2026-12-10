import { Theme } from "@/types/theme";
import { fontStyle } from "@/styles/typography";
import AsyncStorage from "@react-native-async-storage/async-storage";
import DateTimePicker from "@react-native-community/datetimepicker";
import {
  documentDirectory,
  EncodingType,
  writeAsStringAsync,
} from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import { useEffect, useRef, useState } from "react";
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { JournalService } from "@/backend/services/JournalService";
import { NotificationService } from "@/backend/services/NotificationService";
import AmbientBackground from "../AmbientBackground";
import AppHeader from "../AppHeader";
import CustomButton from "../CustomButton";
import GlassCard from "../GlassCard";
import RadioList from "../RadioList";
import CustomSwitch from "../CustomSwitch";
import useTheme from "../../hooks/useTheme";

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

export default function Settings() {
  const { mode, resolvedMode, setTheme, theme } = useTheme();

  const [isExporting, setIsExporting] = useState(false);
  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [isUpdatingReminder, setIsUpdatingReminder] = useState(false);
  const [reminderTime, setReminderTime] = useState(() => {
    const d = new Date();
    d.setHours(20, 0, 0, 0);
    return d;
  });
  const [showPicker, setShowPicker] = useState(false);
  const [showLaunchAlways, setShowLaunchAlways] = useState(true);

  const scheduleDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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
      setShowLaunchAlways(launchSetting !== "false");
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
      // Debounce wheel ticks on iOS so OS notifications aren't scheduled repeatedly
      scheduleDebounceRef.current = setTimeout(() => {
        NotificationService.scheduleDailyReminder(h, m);
      }, 450);
    }
  };

  const styles = createStyles(theme);

  const handleExport = async () => {
    try {
      setIsExporting(true);
      const data = await JournalService.exportAllData();

      if (Platform.OS === "web") {
        const blob = new Blob([data], {
          type: "application/json",
        });

        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `aham_export_${new Date().toISOString().slice(0, 10)}.json`;

        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      } else {
        const fileUri = `${documentDirectory}aham_export.json`;
        await writeAsStringAsync(fileUri, data, {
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
        contentContainerStyle={styles.content}
      >
        <View style={styles.inner}>
          <AppHeader title="Settings" />

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Appearance</Text>
            <GlassCard style={styles.card}>
              <RadioList
                value={mode}
                onChange={setTheme}
                options={[
                  { value: "system", label: "Match System" },
                  { value: "light", label: "Light" },
                  { value: "dark", label: "Dark" },
                ]}
              />

              <View style={[styles.row, styles.rowBorderTop]}>
                <View style={styles.labelGroup}>
                  <Text style={styles.label}>Intro Animation</Text>
                  <Text style={styles.subLabel}>
                    Play breathing mark when opening Aham
                  </Text>
                </View>

                <CustomSwitch
                  value={showLaunchAlways}
                  onValueChange={toggleLaunchAlways}
                />
              </View>
            </GlassCard>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Reminders</Text>
            <GlassCard style={styles.card}>
              {Platform.OS === "web" ? (
                <View style={styles.webReminderBlock}>
                  <Text style={styles.description}>
                    Add a recurring 8:00 PM calendar alert on iPhone, iPad, or
                    Mac—no account or server required.
                  </Text>
                  <CustomButton
                    value="Add Daily Calendar Reminder"
                    onPress={() => downloadDailyReminderICS(20, 0)}
                  />
                </View>
              ) : (
                <>
                  <View style={styles.row}>
                    <View style={styles.labelGroup}>
                      <Text style={styles.label}>Daily Journal Reminder</Text>
                      <Text style={styles.subLabel}>
                        One gentle nudge each day
                      </Text>
                    </View>

                    <CustomSwitch
                      value={reminderEnabled}
                      onValueChange={toggleReminder}
                      disabled={isUpdatingReminder}
                    />
                  </View>

                  {reminderEnabled && (
                    <View style={[styles.row, styles.rowBorderTop]}>
                      <Text style={styles.label}>Reminder Time</Text>

                      {Platform.OS === "ios" ? (
                        <DateTimePicker
                          value={reminderTime}
                          mode="time"
                          display="default"
                          onChange={onChangeTime}
                          themeVariant={resolvedMode === "dark" ? "dark" : "light"}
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
                  )}
                </>
              )}
            </GlassCard>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Your Data</Text>
            <GlassCard style={styles.card}>
              <Text style={styles.description}>
                Everything you write stays privately on this device. Export a
                JSON copy anytime.
              </Text>
              <CustomButton
                value="Export Journal to JSON"
                onPress={handleExport}
                isLoading={isExporting}
              />
            </GlassCard>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
    },

    content: {
      paddingHorizontal: 16,
      paddingTop: 8,
      paddingBottom: 130,
      alignItems: "center",
    },

    inner: {
      width: "100%",
      maxWidth: 680,
    },

    section: {
      marginTop: 22,
    },

    sectionTitle: {
      color: theme.textSecondary,
      ...fontStyle("semibold"),
      fontSize: 12,
      textTransform: "uppercase",
      letterSpacing: 1,
      marginBottom: 8,
      marginLeft: 8,
    },

    card: {
      paddingVertical: 14,
      paddingHorizontal: 16,
    },

    row: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      paddingVertical: 10,
    },

    rowBorderTop: {
      marginTop: 6,
      paddingTop: 14,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: theme.border,
    },

    labelGroup: {
      flex: 1,
      marginRight: 16,
    },

    label: {
      color: theme.text,
      ...fontStyle("medium"),
      fontSize: 16,
    },

    subLabel: {
      color: theme.textMuted,
      ...fontStyle("regular"),
      fontSize: 13,
      marginTop: 2,
    },

    description: {
      color: theme.textSecondary,
      ...fontStyle("regular"),
      fontSize: 14,
      lineHeight: 20,
      marginBottom: 14,
    },

    webReminderBlock: {
      paddingVertical: 4,
    },

    timeButton: {
      backgroundColor: theme.accentSoft,
      paddingHorizontal: 14,
      paddingVertical: 7,
      borderRadius: 980,
    },

    timeText: {
      color: theme.accent,
      ...fontStyle("semibold"),
      fontVariant: ["tabular-nums"],
      fontSize: 15,
    },
  });
