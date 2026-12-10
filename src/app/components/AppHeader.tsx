import { Theme } from "@/types/theme";
import { fontStyle } from "@/styles/typography";
import { StyleSheet, Text, View } from "react-native";
import useTheme from "../hooks/useTheme";
import HamburgerMenu from "./HamburgerMenu";
import { AppHeaderProps } from "@/types/appHeader";

const AppHeader = ({ title, showMenu = false }: AppHeaderProps) => {
  const { theme } = useTheme();
  const styles = createStyles(theme);

  return (
    <View style={styles.wrapper}>
      <View style={styles.header}>
        {showMenu ? (
          <View style={styles.side}>
            <HamburgerMenu />
          </View>
        ) : null}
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
      gap: 10,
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
    side: {
      width: 32,
      alignItems: "center",
    },
  });

export default AppHeader;
