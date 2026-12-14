import { moods } from "@/constants/mood";
import { MoodCardProps } from "@/types/mood";
import { StyleSheet, View } from "react-native";

import GlassCard from "./GlassCard";
import MoodButton from "./MoodButton";

export default function MoodCard({ value, onChange }: MoodCardProps) {
  return (
    <GlassCard>
      <View style={styles.buttonsRow}>
        {moods.map((mood) => (
          <MoodButton
            key={mood.label}
            mood={mood}
            selected={value === mood.label}
            onPress={() => onChange(mood.label)}
          />
        ))}
      </View>
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  buttonsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
});
