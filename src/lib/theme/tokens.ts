export type EnvironmentMode = "academic" | "esoteric";

export interface ThemeTokens {
  bgPrimary: string;
  bgSurface: string;
  bgElevated: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  accentContrast: string;
  border: string;
  borderSubtle: string;
  ornament: string;
}

export interface AppearanceState {
  environment: EnvironmentMode;
  overrides: Partial<ThemeTokens>;
  readerMeasure: "narrow" | "standard" | "wide";
  readerScale: "compact" | "standard" | "large";
}

export const ENVIRONMENT_PRESETS: Record<
  EnvironmentMode,
  {
    label: string;
    subtitle: string;
    tokens: ThemeTokens;
  }
> = {
  academic: {
    label: "Academic / Archival",
    subtitle: "Rag-paper ground, iron-gall ink, rubrication accent, archival hairline geometry.",
    tokens: {
      bgPrimary: "#F6F3EC",
      bgSurface: "#EFEAE0",
      bgElevated: "#FAF8F3",
      textPrimary: "#1A1815",
      textSecondary: "#453F37",
      textMuted: "#6F675C",
      accent: "#7A2E22",
      accentContrast: "#FAF8F3",
      border: "#C9C0B0",
      borderSubtle: "#E2DACB",
      ornament: "#8A6F4D",
    },
  },
  esoteric: {
    label: "Esoteric / Visionary",
    subtitle: "Obsidian vellum ground, bone parchment ink, antique burnished gold, bronze linework.",
    tokens: {
      bgPrimary: "#0E0D0C",
      bgSurface: "#151311",
      bgElevated: "#1C1916",
      textPrimary: "#EAE2D3",
      textSecondary: "#B9AF9E",
      textMuted: "#847A6B",
      accent: "#C5A059",
      accentContrast: "#110F0D",
      border: "#363028",
      borderSubtle: "#24201B",
      ornament: "#9E7E45",
    },
  },
};

export const TOKEN_CSS_VAR_MAP: Record<keyof ThemeTokens, string> = {
  bgPrimary: "--color-bg-primary",
  bgSurface: "--color-bg-surface",
  bgElevated: "--color-bg-elevated",
  textPrimary: "--color-text-primary",
  textSecondary: "--color-text-secondary",
  textMuted: "--color-text-muted",
  accent: "--color-accent",
  accentContrast: "--color-accent-contrast",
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
    description: "Geometric corner ticks, colophon marks, and esoteric linework.",
    fields: [{ key: "ornament", label: "Ornament Linework" }],
  },
];

export const DEFAULT_APPEARANCE_STATE: AppearanceState = {
  environment: "academic",
  overrides: {},
  readerMeasure: "standard",
  readerScale: "standard",
};

export const APPEARANCE_STORAGE_KEY = "sinvesintra.appearance.v1";

export function resolveThemeTokens(state: AppearanceState): ThemeTokens {
  const base = ENVIRONMENT_PRESETS[state.environment].tokens;
  return {
    ...base,
    ...state.overrides,
  };
}

