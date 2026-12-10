import { Props } from "@/types/radioList";
import { Theme } from "@/types/theme";
import { fontStyle } from "@/styles/typography";
import * as Haptics from "expo-haptics";
import { Pressable, StyleSheet, Text, View } from "react-native";
import useTheme from "../hooks/useTheme";

export default function RadioList<T extends string>({
  value,
  onChange,
  options,
}: Props<T>) {
  const { theme } = useTheme();
  const styles = createStyles(theme);

  return (
    <View>
      {options.map((option, index) => {
        const selected = option.value === value;
        const isLast = index === options.length - 1;

        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            onPress={() => {
              if (!selected) {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              }
              onChange(option.value);
            }}
            style={({ pressed }) => [
              styles.row,
              !isLast && styles.rowBorder,
              pressed && styles.pressed,
            ]}
          >
            <Text style={[styles.label, selected && styles.labelSelected]}>
              {option.label}
            </Text>

            <View
              style={[
                styles.outer,
                { borderColor: selected ? theme.accent : theme.textMuted },
              ]}
            >
              {selected && (
                <View
                  style={[styles.inner, { backgroundColor: theme.accent }]}
                />
              )}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingVertical: 13,
      paddingHorizontal: 2,
    },
    rowBorder: {
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: theme.border,
    },
    pressed: {
      opacity: 0.7,
    },
    label: {
      ...fontStyle("regular"),
      fontSize: 16,
      color: theme.text,
    },
    labelSelected: {
      ...fontStyle("medium"),
    },
    outer: {
      width: 22,
      height: 22,
      borderRadius: 11,
      borderWidth: 2,
      justifyContent: "center",
      alignItems: "center",
    },
    inner: {
      width: 11,
      height: 11,
      borderRadius: 5.5,
    },
  });
