import { AppScrollView } from '@/core/components/ui/app-scroll-view';

import {
  ChatBackTitle,
  ChatButton,
} from '@/features/collaboration/presentation/components/ChatUI';

import {
  ProjectPanel,
  ProjectTag,
} from '@/features/projects/presentation/components/ProjectUI';

import {
  formatClosingDate,
} from '@/features/projects/domain/utils/ProjectDateUtils';

import {
  useMiProyectoDetalleViewModel,
} from '../viewmodels/useMisProyectosViewModel';

import type {
  RootStackParamList,
} from '@/navigation/types';

import { BackgroundGradients } from '@/theme/theme';

import {
  useTheme,
  useThemeSettings,
} from '@/theme/useTheme';

import type {
  RouteProp,
} from '@react-navigation/native';

import {
  useNavigation,
  useRoute,
} from '@react-navigation/native';

import type {
  NativeStackNavigationProp,
} from '@react-navigation/native-stack';

import { LinearGradient } from 'expo-linear-gradient';

import { SymbolView } from 'expo-symbols';

import { useState } from 'react';

import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

type Panel =
  | 'participantes'
  | 'avances'
  | null;

export default function MiProyectoDetalleScreen() {
  const navigation =
    useNavigation<
      NativeStackNavigationProp<
        RootStackParamList,
        'MiProyectoDetalle'
      >
    >();

  const route =
    useRoute<
      RouteProp<
        RootStackParamList,
        'MiProyectoDetalle'
      >
    >();

  const theme = useTheme();

  const { isDark } = useThemeSettings();

  const { id } = route.params;

  const vm = useMiProyectoDetalleViewModel(
    Number(id)
  );

  const [panel, setPanel] =
    useState<Panel>(null);

  const proyecto = vm.proyecto;

  function volver() {
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.replace('MainTabs', {
        screen: 'MisProyectos',
      });
    }
  }

  function choosePanel(
    siguiente: Exclude<Panel, null>
  ) {
    setPanel(actual =>
      actual === siguiente
        ? null
        : siguiente
    );
  }

  function abrirEventos() {
    if (!proyecto) return;

    navigation.push('EventosProyecto', {
      idProyecto: proyecto.idProyecto,
      nombreProyecto: proyecto.nombre,
    });
  }

  return (
    <View style={{ flex: 1 }}>

      <LinearGradient
        colors={
          BackgroundGradients[
            isDark ? 'dark' : 'light'
          ]
        }
        locations={[0, 0.24, 0.6, 1]}
        style={{ flex: 1 }}
      >
        <AppScrollView
          contentContainerStyle={styles.scroll}
        >
          <View style={styles.content}>

            <ChatBackTitle
              title="Mis proyectos"
              onBack={volver}
            />

            {vm.cargando ? (
              <ProjectPanel>
                <ActivityIndicator
                  size="large"
                  color={theme.primary}
                />

                <Text
                  style={{
                    color: theme.textSecondary,
                    textAlign: 'center',
                  }}
                >
                  Cargando proyecto...
                </Text>
              </ProjectPanel>

            ) : vm.error || !proyecto ? (
              <ProjectPanel>
                <Text
                  style={{
                    color: theme.danger,
                  }}
                >
                  {vm.error || 'Proyecto no disponible.'}
                </Text>

                <ChatButton
                  label="Volver a intentar"
                  onPress={vm.refrescar}
                />
              </ProjectPanel>

            ) : (
              <>

                {/* INFORMACIÓN PRINCIPAL */}

                <ProjectPanel>
                  <View style={styles.identity}>

                    <View
                      style={[
                        styles.projectIcon,
                        {
                          backgroundColor:
                            theme.backgroundSelected,
                        },
                      ]}
                    >
                      <SymbolView
                        name={{
                          ios: 'graduationcap',
                          android: 'school',
                          web: 'school',
                        }}
                        size={38}
                        tintColor={theme.primary}
                      />
                    </View>

                    <View style={{ flex: 1, gap: 6 }}>
                      <Text
                        style={[
                          styles.name,
                          { color: theme.text },
                        ]}
                      >
                        {proyecto.nombre}
                      </Text>

                      <Text
                        style={[
                          styles.secondary,
                          {
                            color: theme.textSecondary,
                          },
                        ]}
                      >
                        {proyecto.categoria}
                      </Text>
                    </View>
                  </View>

                  <Text
                    style={[
                      styles.secondary,
                      { color: theme.textSecondary },
                    ]}
                  >
                    Líder: {proyecto.lider}
                  </Text>

                  <View style={styles.tags}>
                    <ProjectTag
                      label={`${proyecto.integrantes.length} integrantes`}
                    />

                    <ProjectTag
                      label={`${proyecto.vacantes} vacantes`}
                      accent
                    />
                  </View>

                  <Text
                    style={[
                      styles.secondary,
                      { color: theme.textSecondary },
                    ]}
                  >
                    Tu rol: {proyecto.miRol}
                  </Text>
                </ProjectPanel>

                {/* ROLES DISPONIBLES */}

                <View style={styles.section}>
                  <Text
                    style={[
                      styles.heading,
                      { color: theme.text },
                    ]}
                  >
                    Roles disponibles:
                  </Text>

                  {proyecto.roles.length > 0 ? (
                    proyecto.roles.map(rol => (
                      <ProjectTag
                        key={rol.id}
                        label={`${rol.nombre} · ${rol.cantidad}`}
                      />
                    ))
                  ) : (
                    <Text
                      style={{
                        color: theme.textSecondary,
                      }}
                    >
                      Sin roles registrados.
                    </Text>
                  )}
                </View>

                {/* DESCRIPCIÓN */}

                <ProjectPanel>
                  <Text
                    style={[
                      styles.heading,
                      { color: theme.text },
                    ]}
                  >
                    Descripción:
                  </Text>

                  <Text
                    style={[
                      styles.body,
                      { color: theme.textSecondary },
                    ]}
                  >
                    {proyecto.descripcion ||
                      'Sin descripción.'}
                  </Text>
                </ProjectPanel>

                {/* OBJETIVO */}

                {!!proyecto.objetivo && (
                  <ProjectPanel>
                    <Text
                      style={[
                        styles.heading,
                        { color: theme.text },
                      ]}
                    >
                      Objetivo general:
                    </Text>

                    <Text
                      style={[
                        styles.body,
                        { color: theme.textSecondary },
                      ]}
                    >
                      {proyecto.objetivo}
                    </Text>
                  </ProjectPanel>
                )}

                {/* REQUISITOS */}

                <ProjectPanel>
                  <Text
                    style={[
                      styles.heading,
                      { color: theme.text },
                    ]}
                  >
                    Requisitos:
                  </Text>

                  {proyecto.requisitos.length > 0 ? (
                    proyecto.requisitos.map(
                      (requisito, indice) => (
                        <Text
                          key={indice}
                          style={[
                            styles.body,
                            {
                              color: theme.textSecondary,
                            },
                          ]}
                        >
                          • {requisito}
                        </Text>
                      )
                    )
                  ) : (
                    <Text
                      style={{
                        color: theme.textSecondary,
                      }}
                    >
                      Sin requisitos registrados.
                    </Text>
                  )}
                </ProjectPanel>

                {/* CONVOCATORIA */}

                <View
                  style={[
                    styles.datePanel,
                    {
                      backgroundColor:
                        theme.backgroundSelected,

                      borderColor: theme.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.secondary,
                      { color: theme.textSecondary },
                    ]}
                  >
                    Fecha de cierre convocatoria:
                  </Text>

                  <Text
                    style={{
                      color: theme.primary,
                      fontSize: 22,
                      fontWeight: '700',
                    }}
                  >
                    {proyecto.fechaCierre
                      ? formatClosingDate(
                          proyecto.fechaCierre
                        )
                      : 'Sin fecha registrada'}
                  </Text>
                </View>

                {/* OPCIONES DEL PROYECTO */}

                <ProjectPanel>
                  <Text
                    style={[
                      styles.heading,
                      { color: theme.text },
                    ]}
                  >
                    Opciones del proyecto:
                  </Text>

                  <ChatButton
                    label="Lista de participantes"
                    secondary
                    onPress={() =>
                      choosePanel('participantes')
                    }
                  />

                  <ChatButton
                    label="Eventos"
                    secondary
                    onPress={abrirEventos}
                  />

                  <ChatButton
                    label="Avances"
                    secondary
                    onPress={() =>
                      choosePanel('avances')
                    }
                  />
                </ProjectPanel>

                {/* PARTICIPANTES */}

                {panel === 'participantes' && (
                  <ProjectPanel>
                    <Text
                      style={[
                        styles.heading,
                        { color: theme.text },
                      ]}
                    >
                      Participantes del proyecto
                    </Text>

                    {proyecto.integrantes.map(
                      integrante => (
                        <View
                          key={integrante.idUsuario}
                          style={[
                            styles.member,
                            {
                              borderBottomColor:
                                theme.border,
                            },
                          ]}
                        >
                          <Text
                            style={{
                              color: theme.text,
                              flex: 1,
                              fontWeight: '600',
                            }}
                          >
                            {integrante.nombre}
                          </Text>

                          <Text
                            style={{
                              color: theme.textSecondary,
                              fontSize: 12,
                            }}
                          >
                            {integrante.rol}
                          </Text>
                        </View>
                      )
                    )}
                  </ProjectPanel>
                )}

                {/* AVANCES */}

                {panel === 'avances' && (
                  <ProjectPanel>
                    <Text
                      style={[
                        styles.heading,
                        { color: theme.text },
                      ]}
                    >
                      Avances del proyecto
                    </Text>

                    <Text
                      style={{
                        color: theme.textSecondary,
                      }}
                    >
                      {proyecto.progreso === null
                        ? 'Pendiente de conectar los avances.'
                        : `Progreso: ${proyecto.progreso}%`}
                    </Text>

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
                        style={{
                          width: `${proyecto.progreso ?? 0}%`,
                          height: '100%',
                          backgroundColor: theme.primary,
                          borderRadius: 8,
                        }}
                      />
                    </View>
                  </ProjectPanel>
                )}

              </>
            )}

          </View>
        </AppScrollView>
      </LinearGradient>

      {/* BOTÓN DE CHATS */}

      {!vm.cargando && !vm.error && proyecto && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Abrir chats del proyecto"
          onPress={() =>
            Alert.alert(
              'Chats',
              'Pendiente de conectar los chats con los proyectos reales.'
            )
          }
          style={[
            styles.fab,
            {
              backgroundColor: theme.primary,
              borderColor: theme.onPrimary,
            },
          ]}
        >
          <SymbolView
            name={{
              ios: 'bubble.left.and.bubble.right.fill',
              android: 'forum',
              web: 'forum',
            }}
            size={25}
            tintColor={theme.onPrimary}
          />

          <Text
            style={[
              styles.fabLabel,
              { color: theme.onPrimary },
            ]}
          >
            Chats
          </Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: {
    alignItems: 'center',
    paddingBottom: 116,
  },

  content: {
    width: '100%',
    maxWidth: 640,
    paddingHorizontal: 24,
    paddingTop: 14,
    gap: 19,
  },

  identity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },

  projectIcon: {
    width: 72,
    height: 72,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },

  name: {
    fontSize: 22,
    fontWeight: '700',
  },

  heading: {
    fontSize: 17,
    fontWeight: '700',
  },

  secondary: {
    fontSize: 12,
    lineHeight: 19,
  },

  body: {
    fontSize: 14,
    lineHeight: 22,
  },

  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },

  section: {
    gap: 10,
  },

  datePanel: {
    borderWidth: 1,
    borderRadius: 24,
    padding: 18,
    gap: 7,
  },

  member: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
  },

  track: {
    width: '100%',
    height: 9,
    borderRadius: 8,
    overflow: 'hidden',
  },

  fab: {
    position: 'absolute',
    right: 24,
    bottom: 18,
    height: 58,
    minWidth: 122,
    paddingHorizontal: 18,
    borderWidth: 1,
    borderRadius: 29,
    flexDirection: 'row',
    gap: 9,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#2454DE',
    shadowOpacity: 0.3,
    shadowOffset: {
      width: 0,
      height: 5,
    },
    shadowRadius: 10,
    elevation: 8,
  },

  fabLabel: {
    fontSize: 15,
    fontWeight: '700',
  },
});