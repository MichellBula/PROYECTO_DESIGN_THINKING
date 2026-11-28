
import {
    Platform,
    StyleSheet,
    Text,
    type TextProps,
} from 'react-native';

import {
    Fonts,
    type ThemeColor,
} from '@/theme/theme';

import { useTheme } from '@/theme/useTheme';

export type ThemedTextProps = TextProps & {
  type?:
    | 'default'
    | 'title'
    | 'small'
    | 'smallBold'
    | 'subtitle'
    | 'link'
    | 'linkPrimary'
    | 'code';

  themeColor?: ThemeColor;
};

export function ThemedText({
  style,
  type = 'default',
  themeColor,
  ...rest
}: ThemedTextProps) {
  const theme = useTheme();

  // Los enlaces principales usan el azul del tema.
  const colorKey =
    themeColor ??
    (type === 'linkPrimary' ? 'primary' : 'text');

  return (
    <Text
      style={[
        { color: theme[colorKey] },
        type === 'default' && styles.default,
        type === 'title' && styles.title,
        type === 'small' && styles.small,
        type === 'smallBold' && styles.smallBold,
        type === 'subtitle' && styles.subtitle,
        type === 'link' && styles.link,
        type === 'linkPrimary' && styles.linkPrimary,
        type === 'code' && styles.code,
        style,
      ]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  default: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '500',
  },

  title: {
    fontSize: 32,
    fontWeight: '700',
    lineHeight: 42,
  },

  subtitle: {
    fontSize: 24,
    lineHeight: 32,
    fontWeight: '600',
  },

  small: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500',
  },

  smallBold: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '700',
  },

  link: {
    fontSize: 14,
    lineHeight: 22,
    fontWeight: '500',
  },

  linkPrimary: {
    fontSize: 14,
    lineHeight: 22,
    fontWeight: '600',
  },

  code: {
    fontFamily: Fonts.mono,
    fontWeight:
      Platform.select({ android: '700' }) ?? '500',
    fontSize: 12,
  },
});
