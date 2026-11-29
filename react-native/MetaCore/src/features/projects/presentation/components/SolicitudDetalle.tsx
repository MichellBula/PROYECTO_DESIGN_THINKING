import { ProjectPanel, ProjectTag } from './ProjectUI';

import type {
    DecisionSolicitud,
    Solicitud,
} from '../../domain/entities/Solicitud';

import { BackgroundGradients } from '@/theme/theme';
import { useTheme, useThemeSettings } from '@/theme/useTheme';

import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
    ActivityIndicator,
    Modal,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from 'react-native';

interface Props {
  solicitud: Solicitud;
  procesando: boolean;
  error: string;
  mensaje: string;
  puedeResponder: boolean;
  onCerrar: () => void;
  onResponder: (decision: DecisionSolicitud) => void;
}

function Campo({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  const theme = useTheme();

  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: theme.text }]}>
        {label}
      </Text>

      <View
        style={[
          styles.readonly,
          {
            backgroundColor: theme.card,
            borderColor: theme.border,
          },
        ]}
      >
        <Text
          selectable
          style={{
            color: theme.textSecondary,
            fontSize: 14,
            lineHeight: 22,
          }}
        >
          {value || 'No disponible'}
        </Text>
      </View>
    </View>
  );
}

export default function SolicitudDetalle({
  solicitud,
  procesando,
  error,
  mensaje,
  puedeResponder,
  onCerrar,
  onResponder,
}: Props) {
  const theme = useTheme();
  const { isDark } = useThemeSettings();

  const estado =
    solicitud.estado === 'aceptado'
      ? 'Aceptada'
      : solicitud.estado === 'rechazado'
        ? 'Rechazada'
        : 'Pendiente';

  return (
    <Modal
      visible
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={() => {
        if (!procesando) onCerrar();
      }}
    >
      <LinearGradient
        colors={BackgroundGradients[isDark ? 'dark' : 'light']}
        locations={[0, 0.24, 0.6, 1]}
        style={styles.root}
      >
        <SafeAreaView style={styles.root}>
          <ScrollView
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
          >
            <Pressable
              disabled={procesando}
              onPress={onCerrar}
              accessibilityRole="button"
              style={styles.backButton}
            >
              <Text style={{ color: theme.primary, fontSize: 16 }}>
                ← Volver a solicitudes
              </Text>
            </Pressable>

            <Text style={[styles.title, { color: theme.text }]}>
              Detalle de solicitud
            </Text>

            <ProjectPanel>
              <Text style={[styles.section, { color: theme.text }]}>
                {solicitud.nombreProyecto}
              </Text>

              <ProjectTag label={`Estado: ${estado}`} />

              <Text style={{ color: theme.textSecondary }}>
                Fecha de envío:{' '}
                {solicitud.fechaEnviada.slice(0, 10) || 'No disponible'}
              </Text>
            </ProjectPanel>

            <ProjectPanel>
              <Text style={[styles.section, { color: theme.text }]}>
                Información del postulante
              </Text>

              <Campo
                label="Nombre completo"
                value={solicitud.nombreSolicitante}
              />

              <Campo
                label="Correo institucional"
                value={solicitud.correoSolicitante}
              />

              <Campo
                label="Carrera"
                value={solicitud.carreraSolicitante}
              />

              <Campo
                label="Semestre"
                value={
                  solicitud.semestreSolicitante?.toString() ?? ''
                }
              />
            </ProjectPanel>

            <ProjectPanel>
              <Text style={[styles.section, { color: theme.text }]}>
                Información de la postulación
              </Text>

              <Campo
                label="Rol solicitado"
                value={solicitud.nombreRol}
              />

              <Campo
                label="¿Por qué deseas participar en este proyecto?"
                value={
                  solicitud.comentario ||
                  'El solicitante no agregó un comentario.'
                }
              />

              {!!solicitud.fechaRespuesta && (
                <Campo
                  label="Fecha de respuesta"
                  value={solicitud.fechaRespuesta.slice(0, 10)}
                />
              )}
            </ProjectPanel>

            {solicitud.estado === 'pendiente' && !mensaje && (
              <ProjectPanel>
                <Text style={[styles.section, { color: theme.text }]}>
                  Responder solicitud
                </Text>

                <Text style={{ color: theme.textSecondary }}>
                  Revisa la información antes de tomar una decisión.
                </Text>

                <View style={styles.actions}>
                  <Pressable
                    disabled={procesando || !puedeResponder}
                    onPress={() => onResponder('rechazado')}
                    accessibilityRole="button"
                    style={[
                      styles.button,
                      {
                        borderColor: theme.danger,
                        opacity:
                          procesando || !puedeResponder ? 0.5 : 1,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        color: theme.danger,
                        fontWeight: '600',
                      }}
                    >
                      Rechazar
                    </Text>
                  </Pressable>

                  <Pressable
                    disabled={procesando || !puedeResponder}
                    onPress={() => onResponder('aceptado')}
                    accessibilityRole="button"
                    style={[
                      styles.button,
                      {
                        backgroundColor: theme.primary,
                        borderColor: theme.primary,
                        opacity:
                          procesando || !puedeResponder ? 0.5 : 1,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        color: theme.onPrimary,
                        fontWeight: '600',
                      }}
                    >
                      Aceptar
                    </Text>
                  </Pressable>
                </View>
              </ProjectPanel>
            )}

            {procesando && (
              <View style={styles.loading}>
                <ActivityIndicator color={theme.primary} />

                <Text style={{ color: theme.textSecondary }}>
                  Procesando solicitud...
                </Text>
              </View>
            )}

            {!!error && (
              <ProjectPanel>
                <Text
                  accessibilityRole="alert"
                  style={{ color: theme.danger }}
                >
                  {error}
                </Text>
              </ProjectPanel>
            )}

            {!!mensaje && (
              <ProjectPanel>
                <Text
                  accessibilityRole="alert"
                  style={{
                    color: theme.primary,
                    fontWeight: '600',
                  }}
                >
                  {mensaje}
                </Text>

                <Pressable
                  disabled={procesando}
                  onPress={onCerrar}
                  style={[
                    styles.button,
                    {
                      backgroundColor: theme.primary,
                      borderColor: theme.primary,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: theme.onPrimary,
                      fontWeight: '600',
                    }}
                  >
                    Volver a solicitudes
                  </Text>
                </Pressable>
              </ProjectPanel>
            )}
          </ScrollView>
        </SafeAreaView>
      </LinearGradient>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },

  content: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: 640,
    paddingHorizontal: 24,
    paddingTop: 18,
    paddingBottom: 30,
    gap: 18,
  },

  backButton: {
    paddingVertical: 8,
  },

  title: {
    fontSize: 24,
    fontWeight: '700',
  },

  section: {
    fontSize: 18,
    fontWeight: '700',
  },

  field: {
    gap: 8,
    marginVertical: 5,
  },

  label: {
    fontSize: 14,
    fontWeight: '600',
  },

  readonly: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    minHeight: 48,
    justifyContent: 'center',
  },

  actions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 12,
  },

  button: {
    flex: 1,
    minHeight: 48,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },

  loading: {
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
  },
});