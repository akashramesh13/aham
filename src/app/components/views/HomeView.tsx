import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import AppHeader from "../AppHeader";
import AmbientBackground from "../AmbientBackground";
import TodayOverview from "../TodayOverview";
import useTheme from "../../hooks/useTheme";
import { Theme } from "@/types/theme";
import { SaveState } from "@/types/appHeader";
import { Platform, StyleSheet, View } from "react-native";
import { useState } from "react";

export default function HomeScreen() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const bottomClearance = Math.max(insets.bottom, 16) + 68;
  const styles = createStyles(theme, bottomClearance);
  const [isEditingPast, setIsEditingPast] = useState(false);
  const [saveState, setSaveState] = useState<SaveState>("idle");

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <AmbientBackground />
      <KeyboardAwareScrollView
        showsVerticalScrollIndicator={false}
        style={styles.scrollViewport}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.inner}>
          <AppHeader title="अहम्" saveState={saveState} />
          <TodayOverview
            isEditingPast={isEditingPast}
            setIsEditingPast={setIsEditingPast}
            onSaveStateChange={setSaveState}
          />
        </View>
      </KeyboardAwareScrollView>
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
  });
