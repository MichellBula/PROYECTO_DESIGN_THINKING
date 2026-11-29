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
    errorRespuesta,
    mensaje,
    procesandoId,
    refrescar,
    responderSolicitud,
  } = useSolicitudesViewModel();

  const procesando = procesandoId !== null;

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
                  disabled: procesando,
                }}
                disabled={procesando}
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
                  style={[
                    styles.tabText,
                    {
                      color:
                        tab === value
                          ? theme.onPrimary
                          : theme.textSecondary,
                    },
                  ]}
                >
                  Solicitudes {value}
                </Text>

              </Pressable>

            )
          )}

        </View>

        {/* MENSAJE DE RESPUESTA EXITOSA */}

        {!!mensaje && (

          <ProjectPanel>

            <Text
              accessibilityRole="alert"
              style={[
                styles.message,
                { color: theme.primary },
              ]}
            >
              {mensaje}
            </Text>

          </ProjectPanel>

        )}

        {/* ERROR AL RESPONDER SOLICITUD */}

        {!!errorRespuesta && (

          <ProjectPanel>

            <Text
              accessibilityRole="alert"
              style={[
                styles.message,
                { color: theme.danger },
              ]}
            >
              {errorRespuesta}
            </Text>

          </ProjectPanel>

        )}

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
              style={[
                styles.message,
                { color: theme.danger },
              ]}
            >
              No fue posible cargar las solicitudes.
            </Text>

            <Text
              style={[
                styles.description,
                { color: theme.textSecondary },
              ]}
            >
              {error}
            </Text>

            <Pressable
              onPress={refrescar}
              disabled={procesando}
              style={[
                styles.retryButton,
                {
                  backgroundColor: theme.primary,
                  opacity: procesando ? 0.5 : 1,
                },
              ]}
            >

              <Text
                style={[
                  styles.buttonText,
                  { color: theme.onPrimary },
                ]}
              >
                Volver a intentar
              </Text>

            </Pressable>

          </ProjectPanel>

        ) : solicitudes.length === 0 ? (

          /* SIN SOLICITUDES */

          <ProjectPanel>

            <Text
              style={[
                styles.message,
                { color: theme.text },
              ]}
            >
              No tienes solicitudes {tab}.
            </Text>

            <Text
              style={[
                styles.description,
                { color: theme.textSecondary },
              ]}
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
                style={[
                  styles.projectName,
                  { color: theme.text },
                ]}
              >
                {solicitud.nombreProyecto}
              </Text>

              {/* LÍDER O SOLICITANTE */}

              <Text
                style={[
                  styles.userInfo,
                  { color: theme.textSecondary },
                ]}
              >
                {tab === 'enviadas'
                  ? `Líder: ${solicitud.nombreLider}`
                  : `Solicitante: ${solicitud.nombreSolicitante}`}
              </Text>

              {/* ROL SOLICITADO */}

              <Text
                style={[
                  styles.roleInfo,
                  { color: theme.textSecondary },
                ]}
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
                  style={[
                    styles.date,
                    { color: theme.textSecondary },
                  ]}
                >
                  Fecha de envío:{' '}
                  {solicitud.fechaEnviada.slice(0, 10)}
                </Text>

              )}

              {/* FECHA DE RESPUESTA */}

              {!!solicitud.fechaRespuesta && (

                <Text
                  style={[
                    styles.date,
                    { color: theme.textSecondary },
                  ]}
                >
                  Fecha de respuesta:{' '}
                  {solicitud.fechaRespuesta.slice(0, 10)}
                </Text>

              )}

              {/* SOLICITUDES RECIBIDAS */}

              {tab === 'recibidas' && (

                <>

                  {/* COMENTARIO */}

                  <Text
                    style={[
                      styles.description,
                      { color: theme.textSecondary },
                    ]}
                  >
                    {solicitud.comentario ||
                      'El usuario no agregó un comentario.'}
                  </Text>

                  {/* RESPONDER SOLICITUD */}

                  {solicitud.estado === 'pendiente' && (

                    <View style={styles.actions}>

                      {/* BOTÓN RECHAZAR */}

                      <Pressable
                        onPress={() =>
                          responderSolicitud(
                            solicitud.robleId,
                            'rechazado'
                          )
                        }
                        disabled={procesando}
                        accessibilityRole="button"
                        accessibilityState={{
                          disabled: procesando,
                          busy:
                            procesandoId ===
                            solicitud.robleId,
                        }}
                        style={[
                          styles.action,
                          {
                            borderColor: theme.border,
                            opacity: procesando
                              ? 0.5
                              : 1,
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

                      {/* BOTÓN ACEPTAR */}

                      <Pressable
                        onPress={() =>
                          responderSolicitud(
                            solicitud.robleId,
                            'aceptado'
                          )
                        }
                        disabled={procesando}
                        accessibilityRole="button"
                        accessibilityState={{
                          disabled: procesando,
                          busy:
                            procesandoId ===
                            solicitud.robleId,
                        }}
                        style={[
                          styles.action,
                          {
                            backgroundColor:
                              theme.primary,

                            opacity: procesando
                              ? 0.5
                              : 1,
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

                  {/* INDICADOR DE PROCESAMIENTO */}

                  {procesandoId === solicitud.robleId && (

                    <View style={styles.processing}>

                      <ActivityIndicator
                        size="small"
                        color={theme.primary}
                      />

                      <Text
                        style={[
                          styles.userInfo,
                          { color: theme.textSecondary },
                        ]}
                      >
                        Procesando solicitud...
                      </Text>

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
            disabled={procesando}
            accessibilityRole="button"
            style={[
              styles.refreshButton,
              {
                backgroundColor: theme.card,
                borderColor: theme.border,
                opacity: procesando ? 0.5 : 1,
              },
            ]}
          >

            <Text
              style={[
                styles.buttonText,
                { color: theme.primary },
              ]}
            >
              Actualizar solicitudes
            </Text>

          </Pressable>

        )}

        {/* EXPLORAR PROYECTOS */}

        <Pressable
          disabled={procesando}
          onPress={() =>
            navigation.navigate('MainTabs', {
              screen: 'Buscar',
            })
          }
          style={[
            styles.backLink,
            {
              opacity: procesando ? 0.5 : 1,
            },
          ]}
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
// ESTILOS ESPECÍFICOS DE LA PANTALLA
// Los colores se obtienen del tema global.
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

  tabText: {
    fontSize: 12,
  },

  projectName: {
    fontSize: 17,
    fontWeight: '700',
  },

  userInfo: {
    fontSize: 12,
  },

  roleInfo: {
    fontSize: 13,
  },

  date: {
    fontSize: 11,
  },

  description: {
    lineHeight: 20,
  },

  message: {
    fontWeight: '600',
    lineHeight: 20,
  },

  buttonText: {
    fontWeight: '600',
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

  processing: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    gap: 10,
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