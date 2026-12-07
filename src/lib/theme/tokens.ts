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
    subtitle: "Electric blue, bruised indigo, arterial scarlet, and violet against deep blue-black.",
    tokens: {
      bgPrimary: "#08091C",
      bgSurface: "#11143A",
      bgElevated: "#20265B",
      textPrimary: "#F4F3FF",
      textSecondary: "#D3D4FF",
      textMuted: "#A2A5E8",
      accent: "#AFC0FF",
      accentSecondary: "#F52E50",
      accentTertiary: "#8952FF",
      accentContrast: "#FFFFFF",
      highlight: "#0000FF",
      border: "#7B3B76",
      borderSubtle: "#3A2D67",
      ornament: "#AFC0FF",
    },
  },
  ethereal: {
    label: "Ethereal",
    subtitle: "Porcelain white and cool slate layered with cobalt, teal, and antique gold.",
    tokens: {
      bgPrimary: "#F7F9FC",
      bgSurface: "#E6EBF3",
      bgElevated: "#FFFFFF",
      textPrimary: "#111827",
      textSecondary: "#29364A",
      textMuted: "#526176",
      accent: "#174EA6",
      accentSecondary: "#3949AB",
      accentTertiary: "#008C9E",
      accentContrast: "#FFFFFF",
      highlight: "#B56C12",
      border: "#697B93",
      borderSubtle: "#CFD7E3",
      ornament: "#8C581B",
    },
  },
  abyss: {
    label: "Abyss",
    subtitle: "Blue-black petrol, electric cyan, vermilion, and vivid amber.",
    tokens: {
      bgPrimary: "#07131D",
      bgSurface: "#0C2939",
      bgElevated: "#15556B",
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
    subtitle: "Wine-black, saturated oxblood, vivid scarlet, molten gold, and bone.",
    tokens: {
      bgPrimary: "#13060A",
      bgSurface: "#2A0913",
      bgElevated: "#4A1022",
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

