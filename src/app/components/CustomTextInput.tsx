import { Theme } from "@/types/theme";
import { fontStyle } from "@/styles/typography";
import { forwardRef, useState } from "react";
import { StyleSheet, TextInput, Platform } from "react-native";
import useTheme from "../hooks/useTheme";
import { CustomTextInputProps } from "@/types/customTextInput";

const CustomTextInput = forwardRef<TextInput, CustomTextInputProps>(
  ({ value, onChangeText, style, onFocus, onBlur, ...props }, ref) => {
    const { theme } = useTheme();
    const [focused, setFocused] = useState(false);
    const styles = createStyles(theme, focused);

    return (
      <TextInput
        ref={ref}
        value={value}
        onChangeText={onChangeText}
        selectionColor={theme.accent}
        placeholderTextColor={theme.textMuted}
        underlineColorAndroid="transparent"
        onFocus={(e) => {
          setFocused(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          onBlur?.(e);
        }}
        style={[
          styles.input,
          Platform.OS === "web" ? ({ outlineStyle: "none" } as any) : null,
          style,
        ]}
        {...props}
      />
    );
  }
);

const createStyles = (theme: Theme, focused: boolean) =>
  StyleSheet.create({
    input: {
      marginTop: 2,
      paddingVertical: 11,
      paddingHorizontal: 2,
      color: theme.text,
      borderBottomWidth: focused ? 1.5 : StyleSheet.hairlineWidth,
      borderBottomColor: focused ? theme.accent : theme.border,
      ...fontStyle("regular"),
      fontSize: 16,
      lineHeight: 22,
    },
  });

CustomTextInput.displayName = "CustomTextInput";
export default CustomTextInput;
