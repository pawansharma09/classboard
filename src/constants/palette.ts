import type { BackgroundPattern, BoardMode, FontFamily, ThemeMode } from '../types/board';

export interface ThemePalette {
  id: ThemeMode;
  label: string;
  boardBg: string;
  deskBg: string;
  defaultInk: string;
  gridMinor: string;
  gridMajor: string;
  gridDot: string;
  axisLine: string;
  axisText: string;
  marginLine: string;
  staffLine: string;
  highlighterBlend: GlobalCompositeOperation;
  highlighterAlphaFactor: number;
  slideBorder: string;
}

export const THEMES: Record<ThemeMode, ThemePalette> = {
  light: {
    id: 'light',
    label: 'Light',
    boardBg: '#ffffff',
    deskBg: '#e9eef5',
    defaultInk: '#18181b',
    gridMinor: 'rgba(100, 116, 139, 0.16)',
    gridMajor: 'rgba(71, 85, 105, 0.28)',
    gridDot: 'rgba(100, 116, 139, 0.34)',
    axisLine: 'rgba(30, 41, 59, 0.78)',
    axisText: 'rgba(51, 65, 85, 0.85)',
    marginLine: 'rgba(239, 68, 68, 0.34)',
    staffLine: 'rgba(51, 65, 85, 0.42)',
    highlighterBlend: 'multiply',
    highlighterAlphaFactor: 0.42,
    slideBorder: 'rgba(15, 23, 42, 0.1)',
  },
  dark: {
    id: 'dark',
    label: 'Dark',
    boardBg: '#111827',
    deskBg: '#090e1a',
    defaultInk: '#f1f5f9',
    gridMinor: 'rgba(148, 163, 184, 0.12)',
    gridMajor: 'rgba(148, 163, 184, 0.24)',
    gridDot: 'rgba(148, 163, 184, 0.28)',
    axisLine: 'rgba(226, 232, 240, 0.72)',
    axisText: 'rgba(203, 213, 225, 0.8)',
    marginLine: 'rgba(248, 113, 113, 0.32)',
    staffLine: 'rgba(203, 213, 225, 0.36)',
    highlighterBlend: 'screen',
    highlighterAlphaFactor: 0.34,
    slideBorder: 'rgba(248, 250, 252, 0.12)',
  },
  chalkboard: {
    id: 'chalkboard',
    label: 'Chalkboard',
    boardBg: '#1d3c30',
    deskBg: '#10221b',
    defaultInk: '#faf6e8',
    gridMinor: 'rgba(245, 236, 209, 0.1)',
    gridMajor: 'rgba(245, 236, 209, 0.22)',
    gridDot: 'rgba(245, 236, 209, 0.28)',
    axisLine: 'rgba(250, 246, 232, 0.78)',
    axisText: 'rgba(245, 236, 209, 0.85)',
    marginLine: 'rgba(251, 160, 148, 0.32)',
    staffLine: 'rgba(245, 236, 209, 0.42)',
    highlighterBlend: 'screen',
    highlighterAlphaFactor: 0.32,
    slideBorder: 'rgba(217, 168, 91, 0.55)',
  },
};

export interface ColorSwatch {
  id: string;
  label: string;
  value: string;
  preview: Record<ThemeMode, string>;
}

export const INK_SWATCHES: ColorSwatch[] = [
  {
    id: 'auto',
    label: 'Ink / Chalk',
    value: 'auto',
    preview: { light: '#18181b', dark: '#f1f5f9', chalkboard: '#faf6e8' },
  },
  {
    id: 'slate',
    label: 'Slate',
    value: '#64748b',
    preview: { light: '#64748b', dark: '#94a3b8', chalkboard: '#cbd5e1' },
  },
  {
    id: 'red',
    label: 'Crimson',
    value: '#ef4444',
    preview: { light: '#ef4444', dark: '#f87171', chalkboard: '#fca5a5' },
  },
  {
    id: 'orange',
    label: 'Orange',
    value: '#f97316',
    preview: { light: '#f97316', dark: '#fb923c', chalkboard: '#fdba74' },
  },
  {
    id: 'amber',
    label: 'Yellow',
    value: '#eab308',
    preview: { light: '#eab308', dark: '#facc15', chalkboard: '#fde047' },
  },
  {
    id: 'green',
    label: 'Emerald',
    value: '#16a34a',
    preview: { light: '#16a34a', dark: '#4ade80', chalkboard: '#86efac' },
  },
  {
    id: 'blue',
    label: 'Royal Blue',
    value: '#2563eb',
    preview: { light: '#2563eb', dark: '#60a5fa', chalkboard: '#93c5fd' },
  },
  {
    id: 'purple',
    label: 'Violet',
    value: '#9333ea',
    preview: { light: '#9333ea', dark: '#c084fc', chalkboard: '#d8b4fe' },
  },
  {
    id: 'pink',
    label: 'Rose',
    value: '#ec4899',
    preview: { light: '#ec4899', dark: '#f472b6', chalkboard: '#f9a8d4' },
  },
];

export const HIGHLIGHTER_SWATCHES = [
  { id: 'hl-yellow', label: 'Yellow', value: '#fde047' },
  { id: 'hl-lime', label: 'Green', value: '#86efac' },
  { id: 'hl-cyan', label: 'Sky', value: '#7dd3fc' },
  { id: 'hl-pink', label: 'Pink', value: '#f9a8d4' },
  { id: 'hl-orange', label: 'Peach', value: '#fdba74' },
  { id: 'hl-violet', label: 'Lavender', value: '#d8b4fe' },
];

export const FILL_SWATCHES = [
  { label: 'None', value: 'transparent' },
  { label: 'Ice', value: 'rgba(219, 234, 254, 0.72)' },
  { label: 'Mint', value: 'rgba(220, 252, 231, 0.75)' },
  { label: 'Sun', value: 'rgba(254, 249, 195, 0.8)' },
  { label: 'Blush', value: 'rgba(254, 226, 226, 0.75)' },
  { label: 'Lilac', value: 'rgba(243, 232, 255, 0.78)' },
  { label: 'Peach', value: 'rgba(255, 237, 213, 0.78)' },
  { label: 'Mist', value: 'rgba(241, 245, 249, 0.85)' },
];

export const STICKY_COLORS = [
  { label: 'Lemon', value: '#fef08a', ink: '#422006' },
  { label: 'Mint', value: '#bbf7d0', ink: '#14532d' },
  { label: 'Sky', value: '#bae6fd', ink: '#0c4a6e' },
  { label: 'Rose', value: '#fecdd3', ink: '#881337' },
  { label: 'Lavender', value: '#e9d5ff', ink: '#4c1d95' },
  { label: 'Peach', value: '#fed7aa', ink: '#7c2d12' },
];

export const BOARD_BG_SWATCHES = [
  { label: 'Theme Default', value: '' },
  { label: 'Pure White', value: '#ffffff' },
  { label: 'Warm Paper', value: '#faf7f0' },
  { label: 'Soft Cream', value: '#fefce8' },
  { label: 'Cool Sky', value: '#f0f7ff' },
  { label: 'Slate Dark', value: '#111827' },
  { label: 'Chalk Green', value: '#1d3c30' },
  { label: 'Navy Board', value: '#172554' },
];

export const LASER_COLORS = [
  { label: 'Laser Red', value: '#ff2d55' },
  { label: 'Laser Cyan', value: '#06b6d4' },
  { label: 'Laser Gold', value: '#f59e0b' },
  { label: 'Laser Green', value: '#22c55e' },
];

export const BACKGROUND_PATTERNS: { id: BackgroundPattern; label: string }[] = [
  { id: 'blank', label: 'Blank' },
  { id: 'ruled', label: 'Ruled' },
  { id: 'dotted', label: 'Dotted' },
  { id: 'grid', label: 'Square Grid' },
  { id: 'isometric', label: 'Isometric' },
  { id: 'cartesian', label: 'X-Y Grid' },
  { id: 'music', label: 'Music Staff' },
];

export const FONT_STACKS: Record<FontFamily, string> = {
  sans: '"Plus Jakarta Sans", "Inter", ui-sans-serif, system-ui, sans-serif',
  serif: '"Lora", Georgia, "Times New Roman", serif',
  hand: '"Caveat", "Segoe Print", "Bradley Hand", cursive',
  mono: '"JetBrains Mono", ui-monospace, SFMono-Regular, monospace',
};

export const FONT_LABELS: Record<FontFamily, string> = {
  sans: 'Clean',
  serif: 'Book',
  hand: 'Handwriting',
  mono: 'Code',
};

export const PAGE_DIMENSIONS: Record<BoardMode, { width: number; height: number; label: string } | null> = {
  infinite: null,
  '16:9': { width: 1280, height: 720, label: '16:9 Slides' },
  a4: { width: 794, height: 1123, label: 'A4 Pages' },
  free: { width: 1440, height: 900, label: 'Free Pages' },
};

/** Resolve sentinel 'auto' color cleanly for any active board theme */
export function resolveBoardColor(color: string | undefined, theme: ThemeMode): string {
  if (!color || color === 'auto') {
    return THEMES[theme].defaultInk;
  }
  const swatch = INK_SWATCHES.find((s) => s.value.toLowerCase() === color.toLowerCase());
  if (swatch && theme !== 'light') {
    return swatch.preview[theme];
  }
  return color;
}

export function getStickyInk(bgHex: string): string {
  const preset = STICKY_COLORS.find((s) => s.value.toLowerCase() === bgHex.toLowerCase());
  if (preset) return preset.ink;
  const clean = bgHex.replace('#', '');
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return lum > 0.55 ? '#1e293b' : '#f8fafc';
  }
  return '#1e293b';
}
