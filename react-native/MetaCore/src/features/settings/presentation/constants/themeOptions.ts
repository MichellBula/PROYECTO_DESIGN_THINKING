import type { SymbolView } from 'expo-symbols';
import type { ComponentProps } from 'react';

import type { ThemeMode } from '@/theme/ThemeContext';

export type ThemeOption = {
  mode: ThemeMode;
  title: string;
  description: string;
  icon: ComponentProps<typeof SymbolView>['name'];
};

export const THEME_OPTIONS: ThemeOption[] = [
  {
    mode: 'light',
    title: 'Modo claro',
    description:
      'Utilizar la apariencia clara de MetaCore.',
    icon: {
      ios: 'sun.max.fill',
      android: 'light_mode',
      web: 'light_mode',
    },
  },
  {
    mode: 'dark',
    title: 'Modo oscuro',
    description:
      'Utilizar la apariencia oscura de MetaCore.',
    icon: {
      ios: 'moon.stars.fill',
      android: 'dark_mode',
      web: 'dark_mode',
    },
  },
  {
    mode: 'system',
    title: 'Automático',
    description:
      'Seguir la configuración de tu dispositivo.',
    icon: {
      ios: 'iphone',
      android: 'settings_brightness',
      web: 'settings_brightness',
    },
  },
];