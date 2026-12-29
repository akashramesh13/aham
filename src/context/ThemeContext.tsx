import LoadingDots from "@/components/LoadingDots";
import { getTheme, saveTheme } from "@/storage/theme";
import { ThemeMode } from "@/types/theme";
import { ThemeContextType } from "@/types/themeContext";
import {
  createContext,
  ReactNode,
  useContext,
  useEffect,
  useState,
} from "react";

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>("system");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadTheme = async () => {
      const storedTheme = await getTheme();
      setThemeState(storedTheme);
      setLoading(false);
    };

    loadTheme();
  }, []);

  if (loading) {
    return <LoadingDots />;
  }

  const setTheme = async (newTheme: ThemeMode) => {
    setThemeState(newTheme);
    await saveTheme(newTheme);
  };

  return (
    <ThemeContext.Provider
      value={{
        theme,
        setTheme,
        loading,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useThemeContext() {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error("useThemeContext must be used inside ThemeProvider");
  }

  return context;
}
