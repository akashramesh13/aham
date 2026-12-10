import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Calendar } from "react-native-calendars";
import { SafeAreaView } from "react-native-safe-area-context";

import { JournalService } from "@/backend/services/JournalService";
import { Theme } from "@/types/theme";
import { fontStyle } from "@/styles/typography";
import AmbientBackground from "../AmbientBackground";
import AppHeader from "../AppHeader";
import GlassCard from "../GlassCard";
import MonthYearPicker from "../MonthYearPicker";
import useTheme from "../../hooks/useTheme";

/** Return YYYY-MM-DD in the device's local timezone (not UTC). */
const getLocalDateString = (d: Date = new Date()): string => {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
};

export default function CalendarScreen() {
  const { theme, resolvedMode } = useTheme();
  const styles = createStyles(theme);
  const params = useLocalSearchParams<{ date?: string }>();

  const [markedDates, setMarkedDates] = useState<Record<string, any>>({});
  const [isPickerVisible, setIsPickerVisible] = useState(false);
  const [currentMonth, setCurrentMonth] = useState(
    params.date || getLocalDateString()
  );
  const [selectedDate, setSelectedDate] = useState<string | null>(
    params.date || null
  );

  useEffect(() => {
    if (params.date) {
      setSelectedDate(params.date);
      setCurrentMonth(params.date);
    }
  }, [params.date]);

  const today = getLocalDateString();

  useFocusEffect(
    useCallback(() => {
      JournalService.getAllDates().then((dates) => {
        const marks: Record<string, any> = {};
        dates.forEach((d) => {
          marks[d] = { marked: true, dotColor: theme.accent };
        });
        setMarkedDates(marks);
      });
    }, [theme.accent])
  );

  const buildMarkedDates = () => {
    const result: Record<string, any> = {};

    Object.keys(markedDates).forEach((d) => {
      result[d] = { ...markedDates[d] };
    });

    if (selectedDate) {
      result[selectedDate] = {
        ...(result[selectedDate] || {}),
        selected: true,
      };
    }

    return result;
  };

  const renderCustomHeader = (date: any) => {
    const month = date.toString("MMMM yyyy");
    return (
      <Pressable
        style={({ pressed }) => [
          styles.customHeader,
          pressed && { opacity: 0.72 },
        ]}
        onPress={() => {
          setCurrentMonth(date.toString("yyyy-MM-dd"));
          setIsPickerVisible(true);
        }}
      >
        <Text style={styles.customHeaderText}>{month}</Text>
        <Ionicons name="chevron-down" size={16} color={theme.accent} />
      </Pressable>
    );
  };

  const dayFontFamily = fontStyle("medium").fontFamily;
  const monthFontFamily = fontStyle("semibold", true).fontFamily;

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <AmbientBackground />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.inner}>
          <AppHeader title="Calendar" />

          <GlassCard style={styles.calendarCard}>
            <Calendar
              testID="aham_calendar"
              key={`${currentMonth}-${resolvedMode}`}
              current={currentMonth}
              maxDate={today}
              hideExtraDays={true}
              disableArrowRight={currentMonth.startsWith(today.slice(0, 7))}
              onMonthChange={(month: any) => setCurrentMonth(month.dateString)}
              renderHeader={renderCustomHeader}
              style={styles.calendar}
              theme={{
                backgroundColor: "transparent",
                calendarBackground: "transparent",
                textSectionTitleColor: theme.textMuted,
                selectedDayBackgroundColor: theme.accent,
                selectedDayTextColor: "#FFFFFF",
                todayTextColor: theme.accent,
                dayTextColor: theme.text,
                textDisabledColor: theme.textMuted + "55",
                dotColor: theme.accent,
                selectedDotColor: "#FFFFFF",
                arrowColor: theme.accent,
                monthTextColor: theme.text,
                textDayFontWeight: "500",
                textMonthFontWeight: "600",
                textDayHeaderFontWeight: "600",
                textDayFontSize: 17,
                textMonthFontSize: 20,
                ...(dayFontFamily
                  ? {
                      textDayFontFamily: dayFontFamily,
                      textDayHeaderFontFamily: dayFontFamily,
                    }
                  : {}),
                ...(monthFontFamily ? { textMonthFontFamily: monthFontFamily } : {}),
                weekVerticalMargin: 10,
              }}
              markedDates={buildMarkedDates()}
              onDayPress={(day: any) => {
                setSelectedDate(day.dateString);
                router.push({
                  pathname: "/",
                  params: { tab: "home", date: day.dateString },
                });
              }}
            />
          </GlassCard>

          <Text style={styles.hint}>
            Tap any date to read or add a reflection for that day.
          </Text>
        </View>
      </ScrollView>

      <MonthYearPicker
        visible={isPickerVisible}
        onClose={() => setIsPickerVisible(false)}
        currentDate={currentMonth}
        onSelect={(date) => {
          setCurrentMonth(date);
        }}
      />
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
      paddingBottom: 130,
      alignItems: "center",
    },
    inner: {
      width: "100%",
      maxWidth: 680,
    },
    calendarCard: {
      marginTop: 18,
      padding: 12,
    },
    calendar: {
      borderRadius: 16,
      overflow: "hidden",
    },
    customHeader: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      paddingVertical: 7,
      paddingHorizontal: 14,
      backgroundColor: theme.surface2,
      borderRadius: 980,
    },
    customHeaderText: {
      color: theme.text,
      fontSize: 16,
      ...fontStyle("semibold", true),
    },
    hint: {
      marginTop: 14,
      textAlign: "center",
      color: theme.textMuted,
      ...fontStyle("regular"),
      fontSize: 13.5,
    },
  });
