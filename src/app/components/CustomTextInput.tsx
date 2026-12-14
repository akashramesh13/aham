import { Theme } from "@/types/theme";
import { fontStyle } from "@/styles/typography";
import { forwardRef, useState } from "react";
import { StyleSheet, TextInput, Platform } from "react-native";
import useTheme from "../hooks/useTheme";
import { CustomTextInputProps } from "@/types/customTextInput";

const CustomTextInput = forwardRef<TextInput, CustomTextInputProps>(
  (
    {
      value,
      onChangeText,
      style,
      onFocus,
      onBlur,
      onContentSizeChange,
      borderless = false,
      multiline,
      ...props
    },
    ref
  ) => {
    const { theme } = useTheme();
    const [focused, setFocused] = useState(false);
    const [webHeight, setWebHeight] = useState<number | undefined>(undefined);
    const styles = createStyles(theme, focused, borderless);

    return (
      <TextInput
        ref={ref}
        value={value}
        onChangeText={onChangeText}
        multiline={multiline}
        scrollEnabled={multiline ? false : props.scrollEnabled}
        textAlignVertical={multiline ? "top" : props.textAlignVertical}
        selectionColor={theme.accent}
        placeholderTextColor={theme.textMuted}
        underlineColorAndroid="transparent"
        onContentSizeChange={(e) => {
          if (multiline && Platform.OS === "web") {
            const nextHeight = Math.max(26, e.nativeEvent.contentSize.height);
            setWebHeight(nextHeight);
          }
          onContentSizeChange?.(e);
        }}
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
          multiline && Platform.OS === "web" && webHeight ? { height: webHeight } : null,
          Platform.OS === "web" ? ({ outlineStyle: "none" } as any) : null,
          style,
        ]}
        {...props}
      />
    );
  }
);

const createStyles = (theme: Theme, focused: boolean, borderless: boolean) =>
  StyleSheet.create({
    input: {
      paddingVertical: 6,
      paddingHorizontal: 0,
      color: theme.text,
      borderBottomWidth: borderless
        ? 0
        : focused
          ? 1.5
          : StyleSheet.hairlineWidth,
      borderBottomColor: borderless
        ? "transparent"
        : focused
          ? theme.accent
          : theme.border,
      ...fontStyle("regular"),
      fontSize: 16,
      lineHeight: 23,
    },
  });

CustomTextInput.displayName = "CustomTextInput";
export default CustomTextInput;
