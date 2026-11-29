import type { ReactNode } from 'react';

import { LinearGradient } from 'expo-linear-gradient';

import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { AppScrollView } from '@/core/components/ui/app-scroll-view';

import { ChatBackTitle } from '@/features/collaboration/presentation/components/ChatUI';

import { BackgroundGradients } from '@/theme/theme';

import {
  useTheme,
  useThemeSettings,
} from '@/theme/useTheme';

export function AvancesLayout({
  children,
  footer,
  onBack,
}: {
  children: ReactNode;
  footer?: ReactNode;
  onBack: () => void;
}) {
  const theme = useTheme();
  const { isDark } = useThemeSettings();

  return (
    <LinearGradient
      colors={
        BackgroundGradients[
          isDark ? 'dark' : 'light'
        ]
      }
      locations={[0, 0.24, 0.6, 1]}
      style={styles.root}
    >
      <AppScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.scroll}
      >
        <View style={styles.content}>
          <ChatBackTitle
            title="Avances"
            onBack={onBack}
          />

          {children}
        </View>
      </AppScrollView>

      {!!footer && (
        <View
          style={[
            styles.footer,
            {
              backgroundColor: theme.background,
            },
          ]}
        >
          {footer}
        </View>
      )}
    </LinearGradient>
  );
}

export function AvanceButton({
  label,
  onPress,
  secondary = false,
  disabled = false,
  loading = false,
}: {
  label: string;
  onPress: () => void;
  secondary?: boolean;
  disabled?: boolean;
  loading?: boolean;
}) {
  const theme = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{
        disabled: disabled || loading,
        busy: loading,
      }}
      onPress={onPress}
      disabled={disabled || loading}
      style={[
        styles.button,
        {
          backgroundColor: secondary
            ? theme.card
            : theme.primary,

          borderColor: secondary
            ? theme.border
            : theme.primary,

          opacity: disabled ? 0.5 : 1,
        },
      ]}
    >
      {loading ? (
        <ActivityIndicator
          color={
            secondary
              ? theme.primary
              : theme.onPrimary
          }
        />
      ) : (
        <Text
          style={{
            color: secondary
              ? theme.primary
              : theme.onPrimary,

            fontSize: 14,
            fontWeight: '600',
          }}
        >
          {label}
        </Text>
      )}
    </Pressable>
  );
}

export function BarraProgreso({
  progreso,
  grande = false,
}: {
  progreso: number;
  grande?: boolean;
}) {
  const theme = useTheme();

  const porcentaje = Math.max(
    0,
    Math.min(100, progreso)
  );

  return (
    <View style={{ gap: 12 }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        {!grande && (
          <Text
            style={{
              color: theme.textSecondary,
              fontSize: 13,
            }}
          >
            Progreso:
          </Text>
        )}

        <Text
          style={{
            color: theme.primary,
            fontSize: grande ? 32 : 15,
            fontWeight: '700',
          }}
        >
          {porcentaje}%
        </Text>
      </View>

      <View
        style={[
          styles.track,
          {
            backgroundColor:
              theme.backgroundSelected,
          },
        ]}
      >
        <View
          style={[
            styles.fill,
            {
              width: `${porcentaje}%`,
              backgroundColor: theme.primary,
            },
          ]}
        />
      </View>
    </View>
  );
}

export function AvanceEstado({
  cargando,
  error,
  onRetry,
}: {
  cargando: boolean;
  error: string;
  onRetry: () => void;
}) {
  const theme = useTheme();

  return (
    <View style={styles.status}>
      {cargando ? (
        <>
          <ActivityIndicator
            size="large"
            color={theme.primary}
          />

          <Text
            style={{
              color: theme.textSecondary,
            }}
          >
            Cargando información...
          </Text>
        </>
      ) : (
        <>
          <Text
            style={{
              color: theme.danger,
              textAlign: 'center',
            }}
          >
            {error}
          </Text>

          <AvanceButton
            label="Volver a intentar"
            onPress={onRetry}
          />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },

  scroll: {
    alignItems: 'center',
    paddingBottom: 24,
  },

  content: {
    width: '100%',
    maxWidth: 640,
    paddingHorizontal: 24,
    paddingTop: 18,
    gap: 22,
  },

  footer: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    paddingHorizontal: 24,
    paddingVertical: 14,
  },

  button: {
    minHeight: 52,
    borderWidth: 1,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },

  track: {
    height: 8,
    borderRadius: 8,
    overflow: 'hidden',
  },

  fill: {
    height: '100%',
    borderRadius: 8,
  },

  status: {
    gap: 18,
    paddingVertical: 40,
  },
});