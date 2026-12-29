import LoadingDots from "@/components/LoadingDots";
import { migrateDatabase } from "@/backend/database/migrate";
import { ThemeProvider } from "@/context/ThemeContext";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect, useState } from "react";
import { Platform } from "react-native";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import * as NavigationBar from "expo-navigation-bar";
import { NotificationService } from "@/backend/services/NotificationService";
import useTheme from "@/app/hooks/useTheme";
import LaunchScreen from "@/app/components/LaunchScreen";

SplashScreen.preventAutoHideAsync();

function AppShell() {
  const { resolvedMode } = useTheme();

  return (
    <>
      <StatusBar style={resolvedMode === "dark" ? "light" : "dark"} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: "transparent" },
        }}
      >
        <Stack.Screen name="index" />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  const [isReady, setIsReady] = useState(false);
  const [showLaunch, setShowLaunch] = useState(true);

  const [loaded] = useFonts({
    "TitleFont-Bold": require("../../assets/fonts/Inter/Inter-Bold.ttf"),
    "TitleFont-Medium": require("../../assets/fonts/Inter/Inter-Medium.ttf"),
    "TitleFont-Regular": require("../../assets/fonts/Inter/Inter-Regular.ttf"),
    "CalendarFont-Bold": require("../../assets/fonts/Inter/Inter-Bold.ttf"),
    "CalendarFont-Medium": require("../../assets/fonts/Inter/Inter-Medium.ttf"),
    "CalendarFont-Regular": require("../../assets/fonts/Inter/Inter-Regular.ttf"),
  });

  useEffect(() => {
    async function prepareSystem() {
      // 1. Navigation Bar (edge-to-edge on Android)
      try {
        if (Platform.OS === "android") {
          await NavigationBar.setVisibilityAsync("hidden");
        }
      } catch (e) {
        console.log("NavigationBar API not supported on this device:", e);
      }

      // 2. Notifications: await initialization and reconcile single-schedule state
      try {
        await NotificationService.init();
        await NotificationService.reconcileOnLaunch();
      } catch (e) {
        console.log("Notification init failed:", e);
      }

      // 3. Launch Screen Toggle
      try {
        const showLaunchAlways = await AsyncStorage.getItem("showLaunchAlways");
        if (showLaunchAlways === "false") {
          setShowLaunch(false);
        } else {
          setShowLaunch(true);
        }
      } catch (e) {
        console.log("Failed to read showLaunchAlways:", e);
      }

      // 4. Database Migrations
      try {
        if (Platform.OS !== "web") {
          await migrateDatabase();
        }
      } catch (e) {
        console.error("Migration failed:", e);
      }

      setIsReady(true);
    }

    prepareSystem();
  }, []);

  useEffect(() => {
    if (loaded && isReady && !showLaunch) {
      SplashScreen.hideAsync();
    }
  }, [loaded, isReady, showLaunch]);

  useEffect(() => {
    if (loaded && isReady) return;
    const timer = setTimeout(() => { void SplashScreen.hideAsync(); }, 400);
    return () => clearTimeout(timer);
  }, [loaded, isReady]);

  if (!isReady || !loaded) {
    return <LoadingDots />;
  }

  return (
    <SafeAreaProvider>
      <KeyboardProvider>
        <ThemeProvider>
          {showLaunch ? (
            <LaunchScreen
              onFinish={async () => {
                await AsyncStorage.setItem("hasSeenLaunch", "true");
                setShowLaunch(false);
              }}
            />
          ) : (
            <AppShell />
          )}
        </ThemeProvider>
      </KeyboardProvider>
    </SafeAreaProvider>
  );
}
