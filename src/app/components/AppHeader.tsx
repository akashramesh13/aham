import { Theme } from "@/types/theme";
import { fontStyle } from "@/styles/typography";
import { StyleSheet, Text, View } from "react-native";
import useTheme from "../hooks/useTheme";
import { AppHeaderProps } from "@/types/appHeader";

const AppHeader = ({ title }: AppHeaderProps) => {
  const { theme } = useTheme();
  const styles = createStyles(theme);

  return (
    <View style={styles.wrapper}>
      <View style={styles.header}>
        <Text style={styles.title}>{title ?? "अहम्"}</Text>
      </View>
      <View style={styles.lineStyle} />
    </View>
  );
};

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    wrapper: {
      paddingHorizontal: 4,
      marginTop: 12,
      marginBottom: 4,
    },
    header: {
      flexDirection: "row",
      alignItems: "center",
      paddingBottom: 12,
    },
    title: {
      color: theme.text,
      ...fontStyle("bold", true),
      fontSize: 32,
      letterSpacing: -0.6,
    },
    lineStyle: {
      alignSelf: "stretch",
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: theme.border,
    },
  });

export default AppHeader;
