import { LinearGradient } from 'expo-linear-gradient';

import {
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';

import type { TextInputProps } from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';

import { BackgroundGradients } from '@/theme/theme';
import { useTheme, useThemeSettings } from '@/theme/useTheme';

import { useRegistroViewModel } from '../viewmodels/useRegistroViewModel';

interface Props {
  onVolver: () => void;
}

interface CampoProps extends TextInputProps {
  label: string;
}

function Campo({ label, ...props }: CampoProps) {
  const theme = useTheme();

  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: theme.text }]}>
        {label}
      </Text>

      <TextInput
        placeholderTextColor={theme.textSecondary}
        style={[
          styles.input,
          {
            backgroundColor: theme.card,
            borderColor: theme.border,
            color: theme.text,
          },
        ]}
        {...props}
      />
    </View>
  );
}

export default function RegistroScreen({
  onVolver,
}: Props) {
  const theme = useTheme();
  const { isDark } = useThemeSettings();

  const vm = useRegistroViewModel();

  const editable = !vm.cargando && !vm.registroExitoso;

  return (
    <LinearGradient
      colors={BackgroundGradients[isDark ? 'dark' : 'light']}
      locations={[0, 0.24, 0.6, 1]}
      style={styles.root}
    >
      <SafeAreaView style={styles.root}>
        <KeyboardAvoidingView
          style={styles.root}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.content}
          >
            <Pressable
              disabled={vm.cargando}
              onPress={onVolver}
              accessibilityRole="button"
            >
              <Text style={{ color: theme.primary }}>
                ← Volver al inicio de sesión
              </Text>
            </Pressable>

            <Text style={[styles.brand, { color: theme.primary }]}>
              MetaCore
            </Text>

            <Text style={[styles.title, { color: theme.text }]}>
              Crear cuenta
            </Text>

            <Text
              style={[
                styles.subtitle,
                { color: theme.textSecondary },
              ]}
            >
              Únete a nuestra comunidad universitaria.
            </Text>

            {vm.registroExitoso ? (
              <View
                style={[
                  styles.panel,
                  {
                    backgroundColor: theme.card,
                    borderColor: theme.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.title,
                    { color: theme.text },
                  ]}
                >
                  ¡Cuenta creada!
                </Text>

                <Text
                  style={{
                    color: theme.textSecondary,
                    lineHeight: 22,
                  }}
                >
                  {vm.mensaje}
                </Text>

                <Pressable
                  onPress={onVolver}
                  style={[
                    styles.button,
                    { backgroundColor: theme.primary },
                  ]}
                >
                  <Text style={{ color: theme.onPrimary }}>
                    Iniciar sesión
                  </Text>
                </Pressable>
              </View>
            ) : (
              <View
                style={[
                  styles.panel,
                  {
                    backgroundColor: theme.card,
                    borderColor: theme.border,
                  },
                ]}
              >
                <Campo
                  label="Nombre completo"
                  placeholder="Ingresa tu nombre"
                  value={vm.nombre}
                  onChangeText={vm.setNombre}
                  autoCapitalize="words"
                  editable={editable}
                />

                <Campo
                  label="Correo institucional"
                  placeholder="Ingresa tu correo"
                  value={vm.email}
                  onChangeText={vm.setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  editable={editable}
                />

                <Campo
                  label="Carrera"
                  placeholder="Ingresa tu carrera"
                  value={vm.carrera}
                  onChangeText={vm.setCarrera}
                  editable={editable}
                />

                <Campo
                  label="Semestre"
                  placeholder="Ingresa tu semestre"
                  value={vm.semestre}
                  onChangeText={vm.setSemestre}
                  keyboardType="number-pad"
                  editable={editable}
                />

                <Campo
                  label="Contraseña"
                  placeholder="Mínimo 8 caracteres"
                  value={vm.password}
                  onChangeText={vm.setPassword}
                  secureTextEntry={!vm.passwordVisible}
                  autoCapitalize="none"
                  autoCorrect={false}
                  editable={editable}
                />

                <Campo
                  label="Confirmar contraseña"
                  placeholder="Repite tu contraseña"
                  value={vm.confirmarPassword}
                  onChangeText={vm.setConfirmarPassword}
                  secureTextEntry={!vm.passwordVisible}
                  autoCapitalize="none"
                  autoCorrect={false}
                  editable={editable}
                />

                <Pressable
                  disabled={vm.cargando}
                  onPress={() =>
                    vm.setPasswordVisible(
                      !vm.passwordVisible
                    )
                  }
                >
                  <Text style={{ color: theme.primary }}>
                    {vm.passwordVisible
                      ? 'Ocultar contraseñas'
                      : 'Mostrar contraseñas'}
                  </Text>
                </Pressable>

                {!!vm.error && (
                  <Text
                    accessibilityRole="alert"
                    style={{
                      color: theme.danger,
                      lineHeight: 20,
                    }}
                  >
                    {vm.error}
                  </Text>
                )}

                <Pressable
                  disabled={vm.cargando}
                  onPress={() => void vm.registrar()}
                  accessibilityRole="button"
                  style={[
                    styles.button,
                    {
                      backgroundColor: theme.primary,
                      opacity: vm.cargando ? 0.6 : 1,
                    },
                  ]}
                >
                  {vm.cargando ? (
                    <ActivityIndicator color={theme.onPrimary} />
                  ) : (
                    <Text
                      style={{
                        color: theme.onPrimary,
                        fontWeight: '700',
                      }}
                    >
                      Crear cuenta
                    </Text>
                  )}
                </Pressable>

                <Text
                  style={{
                    color: theme.textSecondary,
                    textAlign: 'center',
                    fontSize: 12,
                  }}
                >
                  ¿Ya creaste tu cuenta pero falta guardar tu perfil?
                </Text>

                <Pressable
                  disabled={vm.cargando}
                  onPress={() => void vm.registrar(true)}
                  style={styles.link}
                >
                  <Text style={{ color: theme.primary }}>
                    Completar registro
                  </Text>
                </Pressable>
              </View>
            )}

            <Pressable
              disabled={vm.cargando}
              onPress={onVolver}
              style={styles.link}
            >
              <Text style={{ color: theme.textSecondary }}>
                ¿Ya tienes una cuenta?{' '}

                <Text
                  style={{
                    color: theme.primary,
                    fontWeight: '700',
                  }}
                >
                  Iniciar sesión
                </Text>
              </Text>
            </Pressable>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },

  content: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    padding: 24,
    gap: 16,
  },

  brand: {
    fontSize: 32,
    fontWeight: '800',
    textAlign: 'center',
    marginTop: 12,
  },

  title: {
    fontSize: 25,
    fontWeight: '700',
    textAlign: 'center',
  },

  subtitle: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },

  panel: {
    padding: 20,
    borderRadius: 20,
    borderWidth: 1,
    gap: 16,
  },

  field: {
    gap: 7,
  },

  label: {
    fontSize: 14,
    fontWeight: '600',
  },

  input: {
    minHeight: 48,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    fontSize: 14,
  },

  button: {
    minHeight: 50,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },

  link: {
    alignItems: 'center',
    paddingVertical: 8,
  },
});