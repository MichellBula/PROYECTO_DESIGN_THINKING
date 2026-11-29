import {
  ProjectPanel,
  ProjectTag,
} from '@/features/projects/presentation/components/ProjectUI';

import type {
  RootStackParamList,
} from '@/navigation/types';

import { BackgroundGradients } from '@/theme/theme';

import {
  useTheme,
  useThemeSettings,
} from '@/theme/useTheme';

import { useNavigation } from '@react-navigation/native';

import type {
  NativeStackNavigationProp,
} from '@react-navigation/native-stack';

import { LinearGradient } from 'expo-linear-gradient';

import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  useSolicitudesViewModel,
} from '../viewmodels/useSolicitudesViewModel';

export default function SolicitudesScreen() {

  const navigation =
    useNavigation<
      NativeStackNavigationProp<RootStackParamList>
    >();

  const theme = useTheme();

  const { isDark } = useThemeSettings();

  const {
    tab,
    setTab,
    solicitudes,
    cargando,
    error,
    refrescar,
  } = useSolicitudesViewModel();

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

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={cargando}
            onRefresh={refrescar}
            tintColor={theme.primary}
            colors={[theme.primary]}
          />
        }
      >

        {/* TÍTULO */}

        <Text
          style={[
            styles.title,
            { color: theme.text },
          ]}
        >
          Solicitudes
        </Text>

        {/* PESTAÑAS */}

        <View style={styles.tabs}>

          {(['enviadas', 'recibidas'] as const).map(
            value => (

              <Pressable
                key={value}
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

            )
          )}

        </View>

        {/* ESTADO DE CARGA */}

        {cargando ? (

          <ProjectPanel>

            <View style={styles.loading}>

              <ActivityIndicator
                size="large"
                color={theme.primary}
              />

              <Text
                style={{
                  color: theme.textSecondary,
                }}
              >
                Cargando solicitudes...
              </Text>

            </View>

          </ProjectPanel>

        ) : error ? (

          /* ESTADO DE ERROR */

          <ProjectPanel>

            <Text
              style={{
                color: theme.danger,
                fontWeight: '600',
              }}
            >
              No fue posible cargar las solicitudes.
            </Text>

            <Text
              style={{
                color: theme.textSecondary,
                lineHeight: 20,
              }}
            >
              {error}
            </Text>

            <Pressable
              onPress={refrescar}
              style={[
                styles.retryButton,
                {
                  backgroundColor: theme.primary,
                },
              ]}
            >

              <Text
                style={{
                  color: theme.onPrimary,
                  fontWeight: '600',
                }}
              >
                Volver a intentar
              </Text>

            </Pressable>

          </ProjectPanel>

        ) : solicitudes.length === 0 ? (

          /* SIN SOLICITUDES */

          <ProjectPanel>

            <Text
              style={{
                color: theme.text,
                fontWeight: '600',
              }}
            >
              No tienes solicitudes {tab}.
            </Text>

            <Text
              style={{
                color: theme.textSecondary,
                lineHeight: 20,
              }}
            >
              {tab === 'enviadas'
                ? 'Las solicitudes que envíes aparecerán aquí.'
                : 'Las postulaciones a tus proyectos aparecerán aquí.'}
            </Text>

          </ProjectPanel>

        ) : (

          /* SOLICITUDES REALES DE ROBLE */

          solicitudes.map(solicitud => (

            <ProjectPanel key={solicitud.robleId}>

              {/* NOMBRE DEL PROYECTO */}

              <Text
                style={{
                  color: theme.text,
                  fontSize: 17,
                  fontWeight: '700',
                }}
              >
                {solicitud.nombreProyecto}
              </Text>

              {/* LÍDER O SOLICITANTE */}

              <Text
                style={{
                  color: theme.textSecondary,
                  fontSize: 12,
                }}
              >
                {tab === 'enviadas'
                  ? `Líder: ${solicitud.nombreLider}`
                  : `Solicitante: ${solicitud.nombreSolicitante}`}
              </Text>

              {/* ROL SOLICITADO */}

              <Text
                style={{
                  color: theme.textSecondary,
                  fontSize: 13,
                }}
              >
                Rol deseado: {solicitud.nombreRol}
              </Text>

              {/* ESTADO */}

              <ProjectTag
                label={`Estado: ${
                  solicitud.estado === 'aceptado'
                    ? 'aceptada'
                    : solicitud.estado === 'rechazado'
                      ? 'rechazada'
                      : 'pendiente'
                }`}
              />

              {/* FECHA DE ENVÍO */}

              {!!solicitud.fechaEnviada && (

                <Text
                  style={{
                    color: theme.textSecondary,
                    fontSize: 11,
                  }}
                >
                  Fecha de envío:{' '}
                  {solicitud.fechaEnviada.slice(0, 10)}
                </Text>

              )}

              {/* FECHA DE RESPUESTA */}

              {!!solicitud.fechaRespuesta && (

                <Text
                  style={{
                    color: theme.textSecondary,
                    fontSize: 11,
                  }}
                >
                  Fecha de respuesta:{' '}
                  {solicitud.fechaRespuesta.slice(0, 10)}
                </Text>

              )}

              {/* COMENTARIO DEL SOLICITANTE */}

              {tab === 'recibidas' && (

                <>

                  <Text
                    style={{
                      color: theme.textSecondary,
                      lineHeight: 20,
                    }}
                  >
                    {solicitud.comentario ||
                      'El usuario no agregó un comentario.'}
                  </Text>

                  {/* ACCIONES PENDIENTES DE CONEXIÓN */}

                  {solicitud.estado === 'pendiente' && (

                    <View style={styles.actions}>

                      <Pressable
                        disabled
                        accessibilityRole="button"
                        accessibilityState={{
                          disabled: true,
                        }}
                        style={[
                          styles.action,
                          {
                            borderColor: theme.border,
                            opacity: 0.5,
                          },
                        ]}
                      >
                        <Text
                          style={{
                            color: theme.danger,
                          }}
                        >
                          Rechazar
                        </Text>
                      </Pressable>

                      <Pressable
                        disabled
                        accessibilityRole="button"
                        accessibilityState={{
                          disabled: true,
                        }}
                        style={[
                          styles.action,
                          {
                            backgroundColor:
                              theme.primary,

                            opacity: 0.5,
                          },
                        ]}
                      >
                        <Text
                          style={{
                            color: theme.onPrimary,
                          }}
                        >
                          Aceptar
                        </Text>
                      </Pressable>

                    </View>

                  )}

                </>

              )}

            </ProjectPanel>

          ))

        )}

        {/* ACTUALIZAR SOLICITUDES */}

        {!cargando && !error && (

          <Pressable
            onPress={refrescar}
            style={[
              styles.refreshButton,
              {
                backgroundColor: theme.card,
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

        {/* EXPLORAR PROYECTOS */}

        <Pressable
          onPress={() =>
            navigation.navigate('MainTabs', {
              screen: 'Buscar',
            })
          }
          style={styles.backLink}
        >

          <Text
            style={{
              color: theme.primary,
            }}
          >
            Explorar proyectos
          </Text>

        </Pressable>

      </ScrollView>

    </LinearGradient>
  );
}

// ======================================================
// ESTILOS
// ======================================================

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

  actions: {
    flexDirection: 'row',
    gap: 12,
  },

  action: {
    flex: 1,
    minHeight: 44,
    borderWidth: 1,
    borderColor: 'transparent',
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },

  loading: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 24,
    gap: 14,
  },

  retryButton: {
    minHeight: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },

  refreshButton: {
    minHeight: 44,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  backLink: {
    paddingVertical: 8,
    alignItems: 'center',
  },

});