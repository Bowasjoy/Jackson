import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  DEFAULT_WEDDING_THEME_ID,
  WEDDING_THEMES,
  WEDDING_THEME_LIST,
  getThemeCssVariables,
  isValidWeddingThemeId,
  type WeddingTheme,
  type WeddingThemeId,
} from '../config/themes';

const THEME_STORAGE_KEY = 'wedding_theme_preference';

interface ThemeContextValue {
  themeId: WeddingThemeId;
  theme: WeddingTheme;
  themes: WeddingTheme[];
  setThemeId: (id: WeddingThemeId) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  themeId: DEFAULT_WEDDING_THEME_ID,
  theme: WEDDING_THEMES[DEFAULT_WEDDING_THEME_ID],
  themes: WEDDING_THEME_LIST,
  setThemeId: () => {},
});

function readStoredThemeId(): WeddingThemeId {
  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (isValidWeddingThemeId(raw)) {
      return raw;
    }
  } catch {
    // Ignore localStorage restrictions (e.g. private browsing)
  }
  return DEFAULT_WEDDING_THEME_ID;
}

function applyThemeToDocument(theme: WeddingTheme) {
  const root = document.documentElement;
  root.setAttribute('data-wedding-theme', theme.id);
  const vars = getThemeCssVariables(theme);
  for (const [key, value] of Object.entries(vars)) {
    root.style.setProperty(key, value);
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [themeId, setThemeIdState] = useState<WeddingThemeId>(() => readStoredThemeId());

  const theme = useMemo(
    () => WEDDING_THEMES[themeId] ?? WEDDING_THEMES[DEFAULT_WEDDING_THEME_ID],
    [themeId]
  );

  useEffect(() => {
    applyThemeToDocument(theme);
  }, [theme]);

  const setThemeId = useCallback((nextId: WeddingThemeId) => {
    if (!isValidWeddingThemeId(nextId)) return;
    setThemeIdState(nextId);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, nextId);
    } catch {
      // Ignore storage quota or private mode issues
    }
  }, []);

  const value = useMemo(
    () => ({
      themeId,
      theme,
      themes: WEDDING_THEME_LIST,
      setThemeId,
    }),
    [themeId, theme, setThemeId]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useWeddingTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}
