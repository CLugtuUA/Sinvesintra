export type EnvironmentMode = "academic" | "esoteric";
export type ThemeId = "visceral" | "transcendent" | "abyss" | "ex-voto" | "phantasm" | "ethereal";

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
    subtitle: "Crimson, ultramarine, and violet against black cherry.",
    tokens: {
      bgPrimary: "#100609",
      bgSurface: "#1D0B13",
      bgElevated: "#30111D",
      textPrimary: "#F4E9EC",
      textSecondary: "#C2A5AE",
      textMuted: "#92757E",
      accent: "#65152D",
      accentSecondary: "#B3264B",
      accentTertiary: "#263D9C",
      accentContrast: "#100609",
      highlight: "#568CEB",
      border: "#4B1E2D",
      borderSubtle: "#30202A",
      ornament: "#9B65D6",
    },
  },
  transcendent: {
    label: "Transcendent",
    subtitle: "Aubergine, violet, and ice-blue with a measured chartreuse signal.",
    tokens: {
      bgPrimary: "#0A0713",
      bgSurface: "#171020",
      bgElevated: "#261432",
      textPrimary: "#F3EDF7",
      textSecondary: "#C8B8D5",
      textMuted: "#9989A8",
      accent: "#32134D",
      accentSecondary: "#7936A8",
      accentTertiary: "#B7DDF0",
      accentContrast: "#0A0713",
      highlight: "#E4E64D",
      border: "#49345B",
      borderSubtle: "#30243D",
      ornament: "#C9A8F5",
    },
  },
  abyss: {
    label: "Abyss",
    subtitle: "Petrol and cyan depth offset by vermilion and aged amber.",
    tokens: {
      bgPrimary: "#030B12",
      bgSurface: "#0A1922",
      bgElevated: "#103B50",
      textPrimary: "#ECF4F7",
      textSecondary: "#A7C2CE",
      textMuted: "#7896A4",
      accent: "#103B50",
      accentSecondary: "#087F91",
      accentTertiary: "#D64A32",
      accentContrast: "#030B12",
      highlight: "#42C5D9",
      border: "#275364",
      borderSubtle: "#1D3541",
      ornament: "#E3B66D",
    },
  },
  "ex-voto": {
    label: "Ex Voto",
    subtitle: "Sculptural oxblood, antique bronze, old gold, and bone.",
    tokens: {
      bgPrimary: "#100708",
      bgSurface: "#1C0B10",
      bgElevated: "#30141B",
      textPrimary: "#E8DECB",
      textSecondary: "#C9B89E",
      textMuted: "#9B897B",
      accent: "#45101D",
      accentSecondary: "#842B38",
      accentTertiary: "#9B7848",
      accentContrast: "#100708",
      highlight: "#D3B875",
      border: "#53252D",
      borderSubtle: "#392128",
      ornament: "#9B7848",
    },
  },
  phantasm: {
    label: "Phantasm",
    subtitle: "Mulberry, magenta, frosted blue, and selective acid green.",
    tokens: {
      bgPrimary: "#09050D",
      bgSurface: "#170C1B",
      bgElevated: "#27102A",
      textPrimary: "#F3E9F2",
      textSecondary: "#C5AFC5",
      textMuted: "#947A98",
      accent: "#47103C",
      accentSecondary: "#B32D89",
      accentTertiary: "#A6D3D9",
      accentContrast: "#09050D",
      highlight: "#B8D64A",
      border: "#4A1A42",
      borderSubtle: "#322036",
      ornament: "#E75CC4",
    },
  },
  ethereal: {
    label: "Ethereal",
    subtitle: "Porcelain, ice blue, lavender, and oxblood with editorial ink.",
    tokens: {
      bgPrimary: "#F1EEE9",
      bgSurface: "#D9E3E8",
      bgElevated: "#FAF8F5",
      textPrimary: "#17131B",
      textSecondary: "#514D59",
      textMuted: "#696571",
      accent: "#A8C3D5",
      accentSecondary: "#B9A5D0",
      accentTertiary: "#D45B9D",
      accentContrast: "#F1EEE9",
      highlight: "#8D263F",
      border: "#A8C3D5",
      borderSubtle: "#C6D3D9",
      ornament: "#71415F",
    },
  },
};

export const ENVIRONMENT_PRESETS: Record<
  EnvironmentMode,
  { label: string; subtitle: string; tokens: ThemeTokens }
> = {
  academic: {
    label: "Visceral · Default",
    subtitle: "The default palette for the independent press.",
    tokens: THEME_PRESETS.visceral.tokens,
  },
  esoteric: {
    label: "Transcendent · Alternate",
    subtitle: "A more atmospheric alternate palette.",
    tokens: THEME_PRESETS.transcendent.tokens,
  },
};

export const DEFAULT_THEME_BY_ENVIRONMENT: Record<EnvironmentMode, ThemeId> = {
  academic: "visceral",
  esoteric: "transcendent",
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
  theme: "visceral",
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

