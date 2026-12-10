import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

const REMINDER_ENABLED_KEY = "reminder_enabled";
const REMINDER_TIME_KEY = "reminder_time";
const DAILY_REMINDER_ID = "aham_daily_journal_reminder";
const CHANNEL_ID = "aham_daily_v5";

export class NotificationService {
  private static initialized = false;
  private static operationQueue: Promise<unknown> = Promise.resolve();

  private static enqueue<T>(task: () => Promise<T>): Promise<T> {
    const next = this.operationQueue.then(task, task);
    this.operationQueue = next.then(
      () => undefined,
      () => undefined
    );
    return next;
  }

  static async init() {
    return this.enqueue(async () => {
      if (!this.initialized) {
        Notifications.setNotificationHandler({
          handleNotification: async () => ({
            shouldShowAlert: true,
            shouldPlaySound: true,
            shouldSetBadge: false,
            shouldShowBanner: true,
            shouldShowList: true,
          }),
        });

        if (Platform.OS === "android") {
          await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
            name: "Daily Reflection Reminder",
            importance: Notifications.AndroidImportance.HIGH,
            vibrationPattern: [0, 200, 150, 200],
            lightColor: "#0071E3",
            sound: "calm_chime.wav",
          });
        }
        this.initialized = true;
      }
    });
  }

  static async requestPermissionsAsync(): Promise<boolean> {
    if (Platform.OS === "web") return false;
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== "granted") {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    return finalStatus === "granted";
  }

  static async scheduleDailyReminder(hour: number, minute: number) {
    if (Platform.OS === "web") return;

    await this.init();

    return this.enqueue(async () => {
      // Inspect existing scheduled notifications first to avoid redundant churn or duplicates
      const existing = await Notifications.getAllScheduledNotificationsAsync();
      if (existing.length === 1) {
        const current = existing[0];
        const trigger = current.trigger as Record<string, any> | null;
        if (
          current.identifier === DAILY_REMINDER_ID &&
          trigger?.hour === hour &&
          trigger?.minute === minute &&
          (Platform.OS !== "android" || trigger?.channelId === CHANNEL_ID)
        ) {
          return;
        }
      }

      // Clear EVERY previously scheduled notification (including older channel versions)
      await Notifications.cancelAllScheduledNotificationsAsync();

      await Notifications.scheduleNotificationAsync({
        identifier: DAILY_REMINDER_ID,
        content: {
          title: "Time to reflect",
          body: "Take a quiet moment to check in and log your day in Aham.",
          sound: "calm_chime.wav",
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DAILY,
          hour,
          minute,
          channelId: CHANNEL_ID,
        },
      });
    });
  }

  static async reconcileOnLaunch() {
    if (Platform.OS === "web") return;

    const enabled = await this.isReminderEnabled();
    if (!enabled) {
      await this.cancelReminders();
      return;
    }

    const { status } = await Notifications.getPermissionsAsync();
    if (status !== "granted") {
      return;
    }

    const { hour, minute } = await this.getReminderTime();
    await this.scheduleDailyReminder(hour, minute);
  }

  static async cancelReminders() {
    if (Platform.OS === "web") return;

    return this.enqueue(async () => {
      await Notifications.cancelAllScheduledNotificationsAsync();
    });
  }

  // --- Storage Helpers ---

  static async isReminderEnabled(): Promise<boolean> {
    const val = await AsyncStorage.getItem(REMINDER_ENABLED_KEY);
    return val === "true";
  }

  static async setReminderEnabled(enabled: boolean) {
    await AsyncStorage.setItem(REMINDER_ENABLED_KEY, String(enabled));
  }

  static async getReminderTime(): Promise<{ hour: number; minute: number }> {
    const val = await AsyncStorage.getItem(REMINDER_TIME_KEY);
    if (val) {
      try {
        const parsed = JSON.parse(val);
        if (
          typeof parsed?.hour === "number" &&
          typeof parsed?.minute === "number"
        ) {
          return parsed;
        }
      } catch {
        // Ignore malformed saved time
      }
    }
    return { hour: 20, minute: 0 };
  }

  static async setReminderTime(hour: number, minute: number) {
    await AsyncStorage.setItem(
      REMINDER_TIME_KEY,
      JSON.stringify({ hour, minute })
    );
  }
}
