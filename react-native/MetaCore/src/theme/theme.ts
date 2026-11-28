import '@/global.css';
import { Platform } from 'react-native';

import DarkColors from './dark-colors.json';
import LightColors from './light-colors.json';

// Colores base de MetaCore.
export const Palette = {
  primary: '#2454DE',
  primaryActive: '#0040FA',
  brand: '#76B1FF',
  accent: '#00E8D9',

  text: '#192440',
  textSecondary: '#52617B',

  white: '#FFFFFF',
  background: '#F8FBFF',
  backgroundBlue: '#EAF7FF',
  backgroundLavender: '#F4F3FF',
  backgroundCyan: '#E2F5FC',

  surface: '#F8FAFF',
  blueSoft: '#EDF2FF',
  border: '#DFE7F5',

  success: '#138765',
  danger: '#DE2424',
} as const;

// Paletas de colores.
export const Colors = {
  light: LightColors,
  dark: DarkColors,
} as const;

// Fondos degradados.
export const BackgroundGradients = {
  light: [
    Palette.background,
    Palette.backgroundBlue,
    Palette.backgroundLavender,
    Palette.backgroundCyan,
  ],
  dark: [
    '#101827',
    '#172136',
    '#1A1B35',
    '#122C3B',
  ],
} as const;

// Tipos del tema.
export type ThemeName = keyof typeof Colors;

export type ThemeColor =
  keyof typeof Colors.light & keyof typeof Colors.dark;

export type AppThemeColors = (typeof Colors)[ThemeName];

// Fuentes según la plataforma.
export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

// Espaciados.
export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

// Bordes redondeados.
export const Radius = {
  small: 12,
  medium: 16,
  large: 24,
  pill: 999,
} as const;

export const BottomTabInset =
  Platform.select({ ios: 50, android: 80 }) ?? 0;

export const MaxContentWidth = 800;