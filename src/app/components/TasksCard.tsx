import { TasksCardProps } from "@/types/tasksCardProps";
import { StyleSheet, View } from "react-native";
import { Theme } from "@/types/theme";
import useTheme from "../hooks/useTheme";
import GlassCard from "./GlassCard";
import TasksSection from "./TasksSection";

export default function TasksCard({
  todayTasks,
  onTodayTasksChange,
  carriedOverTasks,
  onCarriedOverTasksChange,
}: TasksCardProps) {
  const { theme } = useTheme();
  const styles = createStyles(theme);

  return (
    <GlassCard style={styles.card}>
      <TasksSection
        value={todayTasks}
        onChange={onTodayTasksChange}
        allowAdd
      />

      {carriedOverTasks.length > 0 && (
        <View style={styles.carriedWrapper}>
          <TasksSection
            title="Carried over"
            value={carriedOverTasks}
            onChange={onCarriedOverTasksChange}
          />
        </View>
      )}
    </GlassCard>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    card: {
      marginBottom: 20,
      paddingVertical: 10,
      paddingHorizontal: 18,
    },
    carriedWrapper: {
      marginTop: 8,
      paddingTop: 12,
      borderTopWidth: 1,
      borderTopColor: theme.border,
    },
  });
