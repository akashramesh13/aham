import { Platform, TextStyle } from "react-native";

type FontWeightKey = "regular" | "medium" | "semibold" | "bold";

const WEB_STACK =
  '"Inter", -apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", "Helvetica Neue", Helvetica, Arial, sans-serif';
const WEB_DISPLAY_STACK =
  '"Inter", -apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "Helvetica Neue", Helvetica, Arial, sans-serif';

const ANDROID_MAP: Record<FontWeightKey, string> = {
  regular: "TitleFont-Regular",
  medium: "TitleFont-Medium",
  semibold: "TitleFont-Bold",
  bold: "TitleFont-Bold",
};

const WEIGHT_MAP: Record<FontWeightKey, TextStyle["fontWeight"]> = {
  regular: "400",
  medium: "500",
  semibold: "600",
  bold: "700",
};

/**
 * Returns cross-platform Apple-grade typography styles:
 * - iOS uses native SF Pro (system font) with crisp weights
 * - Web uses SF Pro Display/Text on Apple platforms and Inter elsewhere
 * - Android uses bundled Inter static weights (no Roboto fallback)
 */
export function fontStyle(
  weight: FontWeightKey = "regular",
  isDisplay: boolean = false
): Pick<TextStyle, "fontFamily" | "fontWeight"> {
  if (Platform.OS === "ios") {
    return { fontWeight: WEIGHT_MAP[weight] };
  }
  if (Platform.OS === "web") {
    return {
      fontFamily: isDisplay ? WEB_DISPLAY_STACK : WEB_STACK,
      fontWeight: WEIGHT_MAP[weight],
    };
  }
  return {
    fontFamily: ANDROID_MAP[weight],
    fontWeight: WEIGHT_MAP[weight],
  };
}
