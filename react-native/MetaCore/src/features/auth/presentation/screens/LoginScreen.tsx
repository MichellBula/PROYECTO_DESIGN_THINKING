import { useState } from 'react';

import { LinearGradient } from 'expo-linear-gradient';
import { SymbolView } from 'expo-symbols';

import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';

import { AppScrollView } from '@/core/components/ui/app-scroll-view';

import { BackgroundGradients } from '@/theme/theme';

import {
  useTheme,
  useThemeSettings,
} from '@/theme/useTheme';

import { useLoginViewModel } from '../viewmodels/useLoginViewModel';

import RegistroScreen from './RegistroScreen';

export default function LoginScreen() {
  const theme = useTheme();
  const { isDark } = useThemeSettings();

  const [mostrarRegistro, setMostrarRegistro] =
    useState(false);

  const {
    email,
    password,
    passwordVisible,
    error,
    cargando,
    cambiarEmail,
    cambiarPassword,
    alternarPassword,
    ingresar,
  } = useLoginViewModel();

  function abrirRegistro() {
    if (cargando) return;

    cambiarPassword('');
    setMostrarRegistro(true);
  }

  function cerrarRegistro() {
    setMostrarRegistro(false);
  }

  // Mostrar formulario de creación de cuenta.

  if (mostrarRegistro) {
    return (
      <RegistroScreen
        onVolver={cerrarRegistro}
      />
    );
  }

  // Mostrar formulario de inicio de sesión.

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
      <SafeAreaView style={styles.root}>
        <KeyboardAvoidingView
          style={styles.root}
          behavior={
            Platform.OS === 'ios'
              ? 'padding'
              : undefined
          }
        >
          <AppScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.scroll}
          >
            <View style={styles.content}>

              {/* IDENTIDAD DE METACORE */}

              <View style={styles.brand}>
                <Image
                  source={require('@/assets/images/metacore-logo.png')}
                  style={styles.logo}
                  resizeMode="contain"
                  accessibilityLabel="Logo de MetaCore"
                />

                <Text
                  style={[
                    styles.brandName,
                    { color: theme.brand },
                  ]}
                >
                  MetaCore
                </Text>

                <Text
                  style={[
                    styles.subtitle,
                    { color: theme.textSecondary },
                  ]}
                >
                  Conecta, crea y crece.
                </Text>
              </View>

              {/* TARJETA DE INICIO DE SESIÓN */}

              <View
                style={[
                  styles.card,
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
                  ¡Bienvenido!
                </Text>

                <Text
                  style={[
                    styles.description,
                    { color: theme.textSecondary },
                  ]}
                >
                  Inicia sesión para continuar a MetaCore.
                </Text>

                {/* CORREO */}

                <View style={styles.field}>
                  <Text
                    style={[
                      styles.label,
                      { color: theme.text },
                    ]}
                  >
                    Correo institucional
                  </Text>

                  <View
                    style={[
                      styles.inputContainer,
                      {
                        backgroundColor: theme.cardTint,
                        borderColor: theme.border,
                      },
                    ]}
                  >
                    <SymbolView
                      name={{
                        ios: 'envelope',
                        android: 'mail',
                        web: 'mail',
                      }}
                      size={21}
                      tintColor={theme.primary}
                    />

                    <TextInput
                      value={email}
                      onChangeText={cambiarEmail}
                      placeholder="usuario@uninorte.edu.co"
                      placeholderTextColor={
                        theme.textSecondary
                      }
                      keyboardType="email-address"
                      autoCapitalize="none"
                      autoCorrect={false}
                      autoComplete="email"
                      editable={!cargando}
                      accessibilityLabel="Correo institucional"
                      style={[
                        styles.input,
                        { color: theme.text },
                      ]}
                    />
                  </View>
                </View>

                {/* CONTRASEÑA */}

                <View style={styles.field}>
                  <Text
                    style={[
                      styles.label,
                      { color: theme.text },
                    ]}
                  >
                    Contraseña
                  </Text>

                  <View
                    style={[
                      styles.inputContainer,
                      {
                        backgroundColor: theme.cardTint,
                        borderColor: theme.border,
                      },
                    ]}
                  >
                    <SymbolView
                      name={{
                        ios: 'lock',
                        android: 'lock',
                        web: 'lock',
                      }}
                      size={21}
                      tintColor={theme.primary}
                    />

                    <TextInput
                      value={password}
                      onChangeText={cambiarPassword}
                      placeholder="Ingresa tu contraseña"
                      placeholderTextColor={
                        theme.textSecondary
                      }
                      secureTextEntry={!passwordVisible}
                      autoCapitalize="none"
                      autoCorrect={false}
                      autoComplete="current-password"
                      editable={!cargando}
                      accessibilityLabel="Contraseña"
                      onSubmitEditing={ingresar}
                      style={[
                        styles.input,
                        { color: theme.text },
                      ]}
                    />

                    <Pressable
                      onPress={alternarPassword}
                      accessibilityRole="button"
                      accessibilityLabel={
                        passwordVisible
                          ? 'Ocultar contraseña'
                          : 'Mostrar contraseña'
                      }
                      style={styles.eyeButton}
                    >
                      <SymbolView
                        name={{
                          ios: passwordVisible
                            ? 'eye.slash'
                            : 'eye',

                          android: passwordVisible
                            ? 'visibility_off'
                            : 'visibility',

                          web: passwordVisible
                            ? 'visibility_off'
                            : 'visibility',
                        }}
                        size={22}
                        tintColor={theme.icon}
                      />
                    </Pressable>
                  </View>
                </View>

                {/* MENSAJE DE ERROR */}

                {!!error && (
                  <View
                    style={[
                      styles.errorBox,
                      { borderColor: theme.danger },
                    ]}
                  >
                    <Text
                      accessibilityRole="alert"
                      style={{
                        color: theme.danger,
                        fontSize: 12,
                        lineHeight: 18,
                      }}
                    >
                      {error}
                    </Text>
                  </View>
                )}

                {/* BOTÓN DE INICIO DE SESIÓN */}

                <Pressable
                  onPress={ingresar}
                  disabled={cargando}
                  accessibilityRole="button"
                  accessibilityLabel="Iniciar sesión"
                  accessibilityState={{
                    disabled: cargando,
                    busy: cargando,
                  }}
                  style={[
                    styles.loginButton,
                    {
                      backgroundColor: theme.primary,
                      opacity: cargando ? 0.7 : 1,
                    },
                  ]}
                >
                  {cargando ? (
                    <ActivityIndicator
                      color={theme.onPrimary}
                    />
                  ) : (
                    <Text
                      style={[
                        styles.loginButtonText,
                        { color: theme.onPrimary },
                      ]}
                    >
                      Iniciar sesión
                    </Text>
                  )}
                </Pressable>

                {/* SEPARADOR */}

                <View style={styles.separator}>
                  <View
                    style={[
                      styles.separatorLine,
                      { backgroundColor: theme.border },
                    ]}
                  />

                  <Text
                    style={[
                      styles.separatorText,
                      { color: theme.textSecondary },
                    ]}
                  >
                    ¿No tienes una cuenta?
                  </Text>

                  <View
                    style={[
                      styles.separatorLine,
                      { backgroundColor: theme.border },
                    ]}
                  />
                </View>

                {/* BOTÓN CREAR CUENTA */}

                <Pressable
                  onPress={abrirRegistro}
                  disabled={cargando}
                  accessibilityRole="button"
                  accessibilityLabel="Crear cuenta"
                  accessibilityState={{
                    disabled: cargando,
                  }}
                  style={[
                    styles.registerButton,
                    {
                      borderColor: theme.primary,
                      backgroundColor: theme.card,
                      opacity: cargando ? 0.5 : 1,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.registerButtonText,
                      { color: theme.primary },
                    ]}
                  >
                    Crear cuenta
                  </Text>
                </Pressable>
              </View>

              {/* TEXTO INFERIOR */}

              <Text
                style={[
                  styles.footer,
                  { color: theme.textSecondary },
                ]}
              >
                Tu espacio para crear grandes proyectos.
              </Text>

            </View>
          </AppScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },

  scroll: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 36,
  },

  content: {
    width: '100%',
    maxWidth: 440,
    gap: 28,
  },

  brand: {
    alignItems: 'center',
    gap: 8,
  },

  logo: {
    width: 110,
    height: 100,
  },

  brandName: {
    fontSize: 36,
    fontWeight: '700',
  },

  subtitle: {
    fontSize: 14,
    textAlign: 'center',
  },

  card: {
    borderWidth: 1,
    borderRadius: 28,
    padding: 24,
    gap: 20,
    shadowColor: '#314D95',
    shadowOffset: {
      width: 0,
      height: 7,
    },
    shadowOpacity: 0.12,
    shadowRadius: 14,
    elevation: 5,
  },

  title: {
    fontSize: 26,
    fontWeight: '700',
    textAlign: 'center',
  },

  description: {
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
    marginTop: -10,
  },

  field: {
    gap: 8,
  },

  label: {
    fontSize: 13,
    fontWeight: '600',
  },

  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 54,
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 14,
    gap: 10,
  },

  input: {
    flex: 1,
    minWidth: 0,
    fontSize: 13,
    paddingVertical: 12,
  },

  eyeButton: {
    padding: 4,
  },

  errorBox: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
  },

  loginButton: {
    minHeight: 54,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 18,
    marginTop: 4,
  },

  loginButtonText: {
    fontSize: 15,
    fontWeight: '700',
  },

  separator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },

  separatorLine: {
    flex: 1,
    height: 1,
  },

  separatorText: {
    fontSize: 12,
    textAlign: 'center',
  },

  registerButton: {
    minHeight: 54,
    borderWidth: 1,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },

  registerButtonText: {
    fontSize: 15,
    fontWeight: '700',
  },

  footer: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
  },
});