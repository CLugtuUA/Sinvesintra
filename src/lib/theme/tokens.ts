export type EnvironmentMode = "academic" | "esoteric";
export type ThemeId =
  | "visceral"
  | "ethereal"
  | "abyss"
  | "ex-voto";

export interface ThemeTokens {
  bgPrimary: string;
  bgSurface: string;
  bgElevated: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  accentSecondary: string;
  accentTertiary: string;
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
  visceral: {
    label: "Visceral",
    subtitle: "Saturated crimson, electric ultramarine, cold silver, and antique gold on pure black.",
    tokens: {
      bgPrimary: "#000000",
      bgSurface: "#08050A",
      bgElevated: "#1D0612",
      textPrimary: "#FFF0E8",
      textSecondary: "#FFD1DB",
      textMuted: "#C18FA3",
      accent: "#C00032",
      accentSecondary: "#FF164F",
      accentTertiary: "#3D5FFF",
      accentContrast: "#000000",
      highlight: "#00B8FF",
      border: "#A3234B",
      borderSubtle: "#4A1026",
      ornament: "#FFC928",
    },
  },
  ethereal: {
    label: "Ethereal",
    subtitle: "Rosy porcelain with highly saturated ice blue, violet, hot rose, and oxblood.",
    tokens: {
      bgPrimary: "#F2B1E8",
      bgSurface: "#8BCBFF",
      bgElevated: "#FFC0E3",
      textPrimary: "#05020A",
      textSecondary: "#1B1023",
      textMuted: "#33203B",
      accent: "#075CE1",
      accentSecondary: "#712BDA",
      accentTertiary: "#D80A69",
      accentContrast: "#FFFFFF",
      highlight: "#8A0033",
      border: "#004E8A",
      borderSubtle: "#486C93",
      ornament: "#71164E",
    },
  },
  abyss: {
    label: "Abyss",
    subtitle: "Pure black, saturated petrol, electric cyan, vermilion, and vivid amber.",
    tokens: {
      bgPrimary: "#000000",
      bgSurface: "#000F18",
      bgElevated: "#00283A",
      textPrimary: "#E6FAFF",
      textSecondary: "#A7EFFF",
      textMuted: "#69BCD6",
      accent: "#00506A",
      accentSecondary: "#00DDF5",
      accentTertiary: "#FF3217",
      accentContrast: "#001016",
      highlight: "#00E5FF",
      border: "#08708C",
      borderSubtle: "#044250",
      ornament: "#FFB800",
    },
  },
  "ex-voto": {
    label: "Ex Voto",
    subtitle: "Sculptural black, saturated oxblood, vivid scarlet, molten gold, and bone.",
    tokens: {
      bgPrimary: "#000000",
      bgSurface: "#100205",
      bgElevated: "#2B0610",
      textPrimary: "#FFF0DC",
      textSecondary: "#E8C7A0",
      textMuted: "#C59A78",
      accent: "#76001F",
      accentSecondary: "#D10032",
      accentTertiary: "#FF8A00",
      accentContrast: "#000000",
      highlight: "#FFD000",
      border: "#871A35",
      borderSubtle: "#4E0C1E",
      ornament: "#FFC148",
    },
  },
};

export const ENVIRONMENT_PRESETS: Record<
  EnvironmentMode,
  { label: string; subtitle: string; tokens: ThemeTokens }
> = {
  academic: {
    label: "Ethereal · Default",
    subtitle: "The default palette for the independent press.",
    tokens: THEME_PRESETS.ethereal.tokens,
  },
  esoteric: {
    label: "Abyss · Alternate",
    subtitle: "Petrol and cyan depth offset by vermilion and aged amber.",
    tokens: THEME_PRESETS.abyss.tokens,
  },
};

export const DEFAULT_THEME_BY_ENVIRONMENT: Record<EnvironmentMode, ThemeId> = {
  academic: "ethereal",
  esoteric: "abyss",
};

export const LEGACY_THEME_ID_MAP: Record<string, ThemeId> = {
  obsidian: "visceral",
  aureate: "ex-voto",
  petrol: "abyss",
  oxblood: "ex-voto",
  malachite: "abyss",
};

export function resolveThemeId(value: unknown, fallback: ThemeId): ThemeId {
  if (typeof value !== "string") return fallback;
  if (Object.prototype.hasOwnProperty.call(THEME_PRESETS, value)) return value as ThemeId;
  return Object.prototype.hasOwnProperty.call(LEGACY_THEME_ID_MAP, value)
    ? LEGACY_THEME_ID_MAP[value]
    : fallback;
}

export const TOKEN_CSS_VAR_MAP: Record<keyof ThemeTokens, string> = {
  bgPrimary: "--color-bg-primary",
  bgSurface: "--color-bg-surface",
  bgElevated: "--color-bg-elevated",
  textPrimary: "--color-text-primary",
  textSecondary: "--color-text-secondary",
  textMuted: "--color-text-muted",
  accent: "--theme-accent-primary",
  accentSecondary: "--theme-accent-secondary",
  accentTertiary: "--theme-accent-tertiary",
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
      { key: "accentSecondary", label: "Secondary Accent" },
      { key: "accentTertiary", label: "Tertiary Accent" },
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
  theme: "ethereal",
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

