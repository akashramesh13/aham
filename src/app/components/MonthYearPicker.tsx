import React, { useState, useEffect } from "react";
import {
  Modal,
  View,
  Text,
  Pressable,
  StyleSheet,
  ScrollView,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import useTheme from "../hooks/useTheme";
import { Theme } from "@/types/theme";
import { fontStyle } from "@/styles/typography";
import GlassCard from "./GlassCard";

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

interface MonthYearPickerProps {
  visible: boolean;
  onClose: () => void;
  currentDate: string; // YYYY-MM-DD
  onSelect: (date: string) => void;
}

export default function MonthYearPicker({
  visible,
  onClose,
  currentDate,
  onSelect,
}: MonthYearPickerProps) {
  const { theme } = useTheme();
  const styles = createStyles(theme);

  const initialYear = parseInt(currentDate.split("-")[0], 10);
  const initialMonth = parseInt(currentDate.split("-")[1], 10) - 1;

  const [selectedYear, setSelectedYear] = useState(initialYear);
  const [selectedMonth, setSelectedMonth] = useState(initialMonth);

  useEffect(() => {
    if (visible) {
      setSelectedYear(parseInt(currentDate.split("-")[0], 10));
      setSelectedMonth(parseInt(currentDate.split("-")[1], 10) - 1);
    }
  }, [visible, currentDate]);

  const todayDate = new Date();
  const currentRealYear = todayDate.getFullYear();
  const currentRealMonth = todayDate.getMonth();

  const years = Array.from({ length: 21 }, (_, i) => currentRealYear - 20 + i);

  const handleApply = () => {
    let targetMonth = selectedMonth;
    if (selectedYear === currentRealYear && targetMonth > currentRealMonth) {
      targetMonth = currentRealMonth;
      setSelectedMonth(targetMonth);
    }
    const mm = String(targetMonth + 1).padStart(2, "0");
    onSelect(`${selectedYear}-${mm}-01`);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable style={styles.overlay} onPress={onClose}>
        <Pressable onPress={(e) => e.stopPropagation()}>
          <GlassCard style={styles.modalContent}>
            <View style={styles.header}>
              <Text style={styles.title}>Select Month & Year</Text>
              <Pressable
                onPress={onClose}
                style={styles.closeButton}
                accessibilityLabel="Close picker"
              >
                <Ionicons name="close" size={22} color={theme.textSecondary} />
              </Pressable>
            </View>

            <View style={styles.pickersContainer}>
              <ScrollView
                showsVerticalScrollIndicator={false}
                style={styles.scrollColumn}
              >
                {MONTHS.map((m, i) => {
                  const isActive = i === selectedMonth;
                  const isDisabled =
                    selectedYear === currentRealYear && i > currentRealMonth;
                  return (
                    <Pressable
                      key={m}
                      style={[styles.item, isActive && styles.itemActive]}
                      onPress={() => {
                        if (!isDisabled) {
                          Haptics.impactAsync(
                            Haptics.ImpactFeedbackStyle.Light
                          );
                          setSelectedMonth(i);
                        }
                      }}
                    >
                      <Text
                        style={[
                          styles.itemText,
                          isActive && styles.itemTextActive,
                          isDisabled && { opacity: 0.25 },
                        ]}
                      >
                        {m}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              <View style={styles.divider} />

              <ScrollView
                showsVerticalScrollIndicator={false}
                style={styles.scrollColumn}
              >
                {years.map((y) => {
                  const isActive = y === selectedYear;
                  return (
                    <Pressable
                      key={y}
                      style={[styles.item, isActive && styles.itemActive]}
                      onPress={() => {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                        setSelectedYear(y);
                      }}
                    >
                      <Text
                        style={[
                          styles.itemText,
                          isActive && styles.itemTextActive,
                        ]}
                      >
                        {y}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>

            <Pressable
              style={({ pressed }) => [
                styles.applyButton,
                pressed && { opacity: 0.85 },
              ]}
              onPress={handleApply}
            >
              <Text style={styles.applyButtonText}>Apply</Text>
            </Pressable>
          </GlassCard>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    overlay: {
      flex: 1,
      backgroundColor: "rgba(0,0,0,0.45)",
      justifyContent: "center",
      alignItems: "center",
      padding: 24,
    },
    modalContent: {
      width: 320,
      maxHeight: 500,
      backgroundColor: theme.surfaceElevated,
      borderRadius: 20,
      padding: 22,
      alignItems: "center",
    },
    header: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      width: "100%",
      marginBottom: 16,
    },
    title: {
      fontSize: 17,
      ...fontStyle("semibold", true),
      color: theme.text,
    },
    closeButton: {
      padding: 4,
    },
    pickersContainer: {
      flexDirection: "row",
      height: 290,
      width: "100%",
      borderTopWidth: StyleSheet.hairlineWidth,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderColor: theme.border,
      paddingVertical: 12,
    },
    scrollColumn: {
      flex: 1,
    },
    divider: {
      width: StyleSheet.hairlineWidth,
      backgroundColor: theme.border,
      marginHorizontal: 8,
    },
    item: {
      paddingVertical: 11,
      alignItems: "center",
      borderRadius: 10,
    },
    itemActive: {
      backgroundColor: theme.accentSoft,
    },
    itemText: {
      fontSize: 15,
      ...fontStyle("medium"),
      color: theme.textSecondary,
    },
    itemTextActive: {
      color: theme.accent,
      ...fontStyle("semibold"),
    },
    applyButton: {
      marginTop: 18,
      width: "100%",
      height: 46,
      borderRadius: 980,
      backgroundColor: theme.accent,
      alignItems: "center",
      justifyContent: "center",
    },
    applyButtonText: {
      color: "#FFFFFF",
      fontSize: 16,
      ...fontStyle("semibold"),
    },
  });
