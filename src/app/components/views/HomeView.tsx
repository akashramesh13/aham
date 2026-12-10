import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { SafeAreaView } from "react-native-safe-area-context";
import AppHeader from "../AppHeader";
import AmbientBackground from "../AmbientBackground";
import TodayOverview from "../TodayOverview";
import useTheme from "../../hooks/useTheme";
import { Theme } from "@/types/theme";
import { StyleSheet, View } from "react-native";
import { useState } from "react";

export default function HomeScreen() {
  const { theme } = useTheme();
  const styles = createStyles(theme);
  const [isEditingPast, setIsEditingPast] = useState(false);

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <AmbientBackground />
      <KeyboardAwareScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.inner}>
          <AppHeader title="अहम्" />
          <TodayOverview
            isEditingPast={isEditingPast}
            setIsEditingPast={setIsEditingPast}
          />
        </View>
      </KeyboardAwareScrollView>
    </SafeAreaView>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
    },
    scrollContent: {
      paddingHorizontal: 16,
      paddingTop: 8,
      paddingBottom: 110,
      alignItems: "center",
    },
    inner: {
      width: "100%",
      maxWidth: 680,
    },
  });
