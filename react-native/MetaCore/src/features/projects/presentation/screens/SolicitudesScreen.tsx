import {
  ProjectPanel,
  ProjectTag,
} from '@/features/projects/presentation/components/ProjectUI';

import SolicitudDetalle from '../components/SolicitudDetalle';

import type {
  DecisionSolicitud,
  Solicitud,
} from '../../domain/entities/Solicitud';

import type { RootStackParamList } from '@/navigation/types';

import { BackgroundGradients } from '@/theme/theme';
import { useTheme, useThemeSettings } from '@/theme/useTheme';

import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';

import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { useSolicitudesViewModel } from '../viewmodels/useSolicitudesViewModel';

export default function SolicitudesScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const theme = useTheme();
  const { isDark } = useThemeSettings();

  const [seleccionada, setSeleccionada] =
    useState<Solicitud | null>(null);

  const [respuestaSolicitada, setRespuestaSolicitada] =
    useState(false);

  const {
    tab,
    setTab,
    solicitudes,
    cargando,
    error,
    errorRespuesta,
    mensaje,
    procesandoId,
    refrescar,
    responderSolicitud,
  } = useSolicitudesViewModel();

  // Mostrar solamente solicitudes recibidas pendientes.
  // Las enviadas conservan todos sus estados.

  const solicitudesVisibles =
    tab === 'recibidas'
      ? solicitudes.filter(
          solicitud => solicitud.estado === 'pendiente'
        )
      : solicitudes;

  const solicitudActual = seleccionada
    ? solicitudes.find(
        solicitud => solicitud.robleId === seleccionada.robleId
      )
    : undefined;

  const solicitudDetalle = solicitudActual ?? seleccionada;

  const mensajeDetalle =
    respuestaSolicitada ? mensaje ?? '' : '';

  const errorDetalle =
    (respuestaSolicitada ? errorRespuesta : '') ||
    error ||
    '';

  const ocupado = procesandoId !== null || cargando;

  const puedeResponder =
    tab === 'recibidas' &&
    solicitudActual?.estado === 'pendiente' &&
    !ocupado &&
    !error &&
    !mensajeDetalle &&
    !(respuestaSolicitada && errorRespuesta);

  function abrirDetalle(solicitud: Solicitud) {
    if (ocupado) return;

    setRespuestaSolicitada(false);
    setSeleccionada(solicitud);
  }

  function cerrarDetalle() {
    if (ocupado) return;

    setSeleccionada(null);
    setRespuestaSolicitada(false);
    refrescar();
  }

  function responder(decision: DecisionSolicitud) {
    if (!solicitudActual || !puedeResponder) return;

    setRespuestaSolicitada(true);

    void responderSolicitud(
      solicitudActual.robleId,
      decision
    );
  }

  return (
    <LinearGradient
      colors={BackgroundGradients[isDark ? 'dark' : 'light']}
      locations={[0, 0.24, 0.6, 1]}
      style={styles.root}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={cargando}
            onRefresh={refrescar}
            tintColor={theme.primary}
            colors={[theme.primary]}
          />
        }
      >
        <Text style={[styles.title, { color: theme.text }]}>
          Solicitudes
        </Text>

        {/* Pestañas */}

        <View style={styles.tabs}>
          {(['enviadas', 'recibidas'] as const).map(value => (
            <Pressable
              key={value}
              disabled={procesandoId !== null}
              accessibilityRole="button"
              accessibilityState={{
                selected: tab === value,
              }}
              onPress={() => setTab(value)}
              style={[
                styles.tab,
                {
                  backgroundColor:
                    tab === value
                      ? theme.primary
                      : theme.card,
                },
              ]}
            >
              <Text
                style={{
                  color:
                    tab === value
                      ? theme.onPrimary
                      : theme.textSecondary,
                  fontSize: 12,
                }}
              >
                Solicitudes {value}
              </Text>
            </Pressable>
          ))}
        </View>

        {/* Mensajes */}

        {!!mensaje && !seleccionada && (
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
          </ProjectPanel>
        )}

        {!!errorRespuesta && !seleccionada && (
          <ProjectPanel>
            <Text
              accessibilityRole="alert"
              style={{ color: theme.danger }}
            >
              {errorRespuesta}
            </Text>
          </ProjectPanel>
        )}

        {/* Listado de solicitudes */}

        {cargando ? (
          <ProjectPanel>
            <View style={styles.loading}>
              <ActivityIndicator
                size="large"
                color={theme.primary}
              />

              <Text style={{ color: theme.textSecondary }}>
                Cargando solicitudes...
              </Text>
            </View>
          </ProjectPanel>
        ) : error ? (
          <ProjectPanel>
            <Text style={{ color: theme.danger }}>
              {error}
            </Text>

            <Pressable
              onPress={refrescar}
              style={[
                styles.button,
                { backgroundColor: theme.primary },
              ]}
            >
              <Text style={{ color: theme.onPrimary }}>
                Volver a intentar
              </Text>
            </Pressable>
          </ProjectPanel>
        ) : solicitudesVisibles.length === 0 ? (
          <ProjectPanel>
            <Text
              style={{
                color: theme.text,
                fontWeight: '600',
              }}
            >
              {tab === 'recibidas'
                ? 'No tienes solicitudes pendientes.'
                : 'No tienes solicitudes enviadas.'}
            </Text>

            <Text style={{ color: theme.textSecondary }}>
              {tab === 'recibidas'
                ? 'Las nuevas postulaciones a tus proyectos aparecerán aquí.'
                : 'Las solicitudes que envíes aparecerán aquí.'}
            </Text>
          </ProjectPanel>
        ) : (
          solicitudesVisibles.map(solicitud => {
            const estado =
              solicitud.estado === 'aceptado'
                ? 'Aceptada'
                : solicitud.estado === 'rechazado'
                  ? 'Rechazada'
                  : 'Pendiente';

            return (
              <ProjectPanel key={solicitud.robleId}>
                <Text
                  style={{
                    color: theme.text,
                    fontSize: 17,
                    fontWeight: '700',
                  }}
                >
                  {solicitud.nombreProyecto}
                </Text>

                <Text style={{ color: theme.textSecondary }}>
                  {tab === 'enviadas'
                    ? `Líder: ${solicitud.nombreLider}`
                    : `Solicitante: ${solicitud.nombreSolicitante}`}
                </Text>

                <Text style={{ color: theme.textSecondary }}>
                  Rol solicitado: {solicitud.nombreRol}
                </Text>

                <ProjectTag label={`Estado: ${estado}`} />

                {!!solicitud.fechaEnviada && (
                  <Text
                    style={{
                      color: theme.textSecondary,
                      fontSize: 12,
                    }}
                  >
                    Enviada:{' '}
                    {solicitud.fechaEnviada.slice(0, 10)}
                  </Text>
                )}

                {!!solicitud.fechaRespuesta && (
                  <Text
                    style={{
                      color: theme.textSecondary,
                      fontSize: 12,
                    }}
                  >
                    Respondida:{' '}
                    {solicitud.fechaRespuesta.slice(0, 10)}
                  </Text>
                )}

                {tab === 'recibidas' && (
                  <Pressable
                    disabled={ocupado}
                    accessibilityRole="button"
                    onPress={() => abrirDetalle(solicitud)}
                    style={[
                      styles.button,
                      {
                        backgroundColor: theme.primary,
                        opacity: ocupado ? 0.5 : 1,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        color: theme.onPrimary,
                        fontWeight: '600',
                      }}
                    >
                      Ver solicitud
                    </Text>
                  </Pressable>
                )}
              </ProjectPanel>
            );
          })
        )}

        {/* Actualizar solicitudes */}

        {!cargando && !error && (
          <Pressable
            onPress={refrescar}
            disabled={procesandoId !== null}
            accessibilityRole="button"
            style={[
              styles.button,
              {
                backgroundColor: theme.card,
                borderWidth: 1,
                borderColor: theme.border,
              },
            ]}
          >
            <Text
              style={{
                color: theme.primary,
                fontWeight: '600',
              }}
            >
              Actualizar solicitudes
            </Text>
          </Pressable>
        )}

        <Pressable
          disabled={procesandoId !== null}
          onPress={() =>
            navigation.navigate('MainTabs', {
              screen: 'Buscar',
            })
          }
          style={styles.backLink}
        >
          <Text style={{ color: theme.primary }}>
            Explorar proyectos
          </Text>
        </Pressable>
      </ScrollView>

      {/* Formulario de detalle */}

      {solicitudDetalle && (
        <SolicitudDetalle
          solicitud={solicitudDetalle}
          procesando={ocupado}
          error={errorDetalle}
          mensaje={mensajeDetalle}
          puedeResponder={puedeResponder}
          onCerrar={cerrarDetalle}
          onResponder={responder}
        />
      )}
    </LinearGradient>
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

  title: {
    fontSize: 24,
    lineHeight: 34,
    fontWeight: '700',
  },

  tabs: {
    flexDirection: 'row',
    gap: 8,
  },

  tab: {
    flex: 1,
    borderRadius: 16,
    paddingVertical: 12,
    alignItems: 'center',
  },

  button: {
    minHeight: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },

  backLink: {
    paddingVertical: 8,
    alignItems: 'center',
  },

  loading: {
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
  },
});