export type EnvironmentMode = "academic" | "esoteric";
export type ThemeId = "obsidian" | "aureate" | "petrol" | "oxblood" | "malachite";

export interface ThemeTokens {
  bgPrimary: string;
  bgSurface: string;
  bgElevated: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  accentContrast: string;
  highlight: string;
  border: string;
  borderSubtle: string;
  ornament: string;
}

export interface AppearanceState {
  environment: EnvironmentMode;
  theme: ThemeId;
  overrides: Partial<ThemeTokens>;
  readerMeasure: "narrow" | "standard" | "wide";
  readerScale: "compact" | "standard" | "large";
}

export const THEME_PRESETS: Record<
  ThemeId,
  { label: string; subtitle: string; tokens: ThemeTokens }
> = {
  obsidian: {
    label: "Obsidian",
    subtitle: "Near-black, charcoal, and restrained plum with warm editorial text.",
    tokens: {
      bgPrimary: "#050507",
      bgSurface: "#101014",
      bgElevated: "#1B101B",
      textPrimary: "#F1EBDD",
      textSecondary: "#A49AA5",
      textMuted: "#817783",
      accent: "#63314D",
      accentContrast: "#050507",
      highlight: "#D34EB4",
      border: "#302633",
      borderSubtle: "#211B23",
      ornament: "#966094",
    },
  },
  aureate: {
    label: "Aureate",
    subtitle: "Aged gold, bronze, and architectural warmth on a dark ground.",
    tokens: {
      bgPrimary: "#17120B",
      bgSurface: "#21170F",
      bgElevated: "#392719",
      textPrimary: "#F1EBDD",
      textSecondary: "#B7A98D",
      textMuted: "#8D8069",
      accent: "#795519",
      accentContrast: "#17120B",
      highlight: "#CFB96F",
      border: "#513E28",
      borderSubtle: "#382B1D",
      ornament: "#997B48",
    },
  },
  petrol: {
    label: "Petrol",
    subtitle: "Mineral blue-green tones with the depth of a dark ocean surface.",
    tokens: {
      bgPrimary: "#071516",
      bgSurface: "#101F20",
      bgElevated: "#1B2E30",
      textPrimary: "#E8F0EC",
      textSecondary: "#A0B8B2",
      textMuted: "#78918B",
      accent: "#2C6363",
      accentContrast: "#071516",
      highlight: "#78C5B7",
      border: "#32494C",
      borderSubtle: "#233638",
      ornament: "#466F6D",
    },
  },
  oxblood: {
    label: "Oxblood",
    subtitle: "Deep burgundy and restrained crimson with a warm, considered contrast.",
    tokens: {
      bgPrimary: "#100609",
      bgSurface: "#240C14",
      bgElevated: "#300819",
      textPrimary: "#F1EBDD",
      textSecondary: "#BDA3AA",
      textMuted: "#927982",
      accent: "#63171A",
      accentContrast: "#100609",
      highlight: "#C17B8B",
      border: "#4F0929",
      borderSubtle: "#35101F",
      ornament: "#8B2029",
    },
  },
  malachite: {
    label: "Malachite",
    subtitle: "Dark botanical greens drawn from jade, mineral, and emerald surfaces.",
    tokens: {
      bgPrimary: "#07110F",
      bgSurface: "#10251F",
      bgElevated: "#183B32",
      textPrimary: "#E8F0E8",
      textSecondary: "#A5B8A9",
      textMuted: "#7F9888",
      accent: "#286451",
      accentContrast: "#07110F",
      highlight: "#65B68B",
      border: "#286451",
      borderSubtle: "#1D4136",
      ornament: "#39866B",
    },
  },
};

export const ENVIRONMENT_PRESETS: Record<
  EnvironmentMode,
  { label: string; subtitle: string; tokens: ThemeTokens }
> = {
  academic: {
    label: "Obsidian · Default",
    subtitle: "The dark editorial default palette.",
    tokens: THEME_PRESETS.obsidian.tokens,
  },
  esoteric: {
    label: "Aureate · Alternate",
    subtitle: "A restrained palette in aged gold and bronze.",
    tokens: THEME_PRESETS.aureate.tokens,
  },
};

export const TOKEN_CSS_VAR_MAP: Record<keyof ThemeTokens, string> = {
  bgPrimary: "--color-bg-primary",
  bgSurface: "--color-bg-surface",
  bgElevated: "--color-bg-elevated",
  textPrimary: "--color-text-primary",
  textSecondary: "--color-text-secondary",
  textMuted: "--color-text-muted",
  accent: "--theme-accent-primary",
  accentContrast: "--color-accent-contrast",
  highlight: "--theme-highlight",
  border: "--color-border",
  borderSubtle: "--color-border-subtle",
  ornament: "--color-ornament",
};

export interface CustomizableTokenGroup {
  id: "backgrounds" | "typography" | "accents" | "borders" | "ornaments";
  label: string;
  description: string;
  fields: Array<{
    key: keyof ThemeTokens;
    label: string;
  }>;
}

export const CUSTOMIZABLE_TOKEN_GROUPS: CustomizableTokenGroup[] = [
  {
    id: "backgrounds",
    label: "Backgrounds",
    description: "Primary folio ground, secondary surface panels, and elevated overlays.",
    fields: [
      { key: "bgPrimary", label: "Folio Ground" },
      { key: "bgSurface", label: "Archival Surface" },
      { key: "bgElevated", label: "Elevated Sheet" },
    ],
  },
  {
    id: "typography",
    label: "Typography",
    description: "Primary ink, secondary commentary, and marginalia/catalog notes.",
    fields: [
      { key: "textPrimary", label: "Primary Ink" },
      { key: "textSecondary", label: "Secondary Ink" },
      { key: "textMuted", label: "Marginalia Ink" },
    ],
  },
  {
    id: "accents",
    label: "Accents",
    description: "Rubrication markers, interactive emphasis, and contrast ink.",
    fields: [
      { key: "accent", label: "Primary Accent" },
      { key: "accentContrast", label: "Accent Ink" },
      { key: "highlight", label: "Highlight" },
    ],
  },
  {
    id: "borders",
    label: "Borders",
    description: "Structural hairlines and subtle column dividers.",
    fields: [
      { key: "border", label: "Primary Rule" },
      { key: "borderSubtle", label: "Subtle Rule" },
    ],
  },
  {
    id: "ornaments",
    label: "Decorative Elements",
    description: "Fine divider details and restrained secondary color accents.",
    fields: [{ key: "ornament", label: "Secondary Accent" }],
  },
];

export const DEFAULT_APPEARANCE_STATE: AppearanceState = {
  environment: "academic",
  theme: "obsidian",
  overrides: {},
  readerMeasure: "standard",
  readerScale: "standard",
};

export const APPEARANCE_STORAGE_KEY = "sinvesintra.appearance.v1";

export function resolveThemeTokens(state: AppearanceState): ThemeTokens {
  const base = THEME_PRESETS[state.theme].tokens;
  return {
    ...base,
    ...state.overrides,
  };
}

