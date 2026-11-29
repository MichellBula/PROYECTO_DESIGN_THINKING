import { LinearGradient } from 'expo-linear-gradient';
import { SymbolView } from 'expo-symbols';

import {
    ActivityIndicator,
    Pressable,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from 'react-native';

import type {
    NativeStackScreenProps,
} from '@react-navigation/native-stack';

import type {
    RootStackParamList,
} from '@/navigation/types';

import { BackgroundGradients } from '@/theme/theme';
import { useTheme, useThemeSettings } from '@/theme/useTheme';

import { ChatBackTitle } from '@/features/collaboration/presentation/components/ChatUI';

import CalendarioEventos from '../components/CalendarioEventos';
import EventoDetalle from '../components/EventoDetalle';
import FormularioEvento from '../components/FormularioEvento';

import { useEventosViewModel } from '../viewmodels/useEventosViewModel';

type Props = NativeStackScreenProps<
  RootStackParamList,
  'EventosProyecto'
>;

export default function EventosScreen({
  route,
  navigation,
}: Props) {
  const theme = useTheme();
  const { isDark } = useThemeSettings();

  const {
    idProyecto,
    nombreProyecto,
  } = route.params;

  const vm = useEventosViewModel(idProyecto);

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
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl
            refreshing={vm.cargando}
            onRefresh={vm.refrescar}
            tintColor={theme.primary}
            colors={[theme.primary]}
          />
        }
      >
        <View style={styles.content}>

          <ChatBackTitle
            title="Eventos del proyecto"
            onBack={() => navigation.goBack()}
          />

          <Text
            style={[
              styles.projectName,
              { color: theme.textSecondary },
            ]}
          >
            {nombreProyecto}
          </Text>

          {/* Selector semanal / mensual */}

          <View
            style={[
              styles.tabs,
              {
                backgroundColor: theme.cardTint,
              },
            ]}
          >
            {(['semanal', 'mensual'] as const).map(vista => {
              const seleccionada = vm.vista === vista;

              const color = seleccionada
                ? theme.onPrimary
                : theme.textSecondary;

              return (
                <Pressable
                  key={vista}
                  onPress={() => vm.cambiarVista(vista)}
                  accessibilityRole="button"
                  accessibilityState={{
                    selected: seleccionada,
                  }}
                  style={[
                    styles.tab,
                    {
                      backgroundColor: seleccionada
                        ? theme.primary
                        : 'transparent',
                    },
                  ]}
                >
                  <SymbolView
                    name={
                      vista === 'semanal'
                        ? {
                            ios: 'calendar',
                            android: 'view_week',
                            web: 'view_week',
                          }
                        : {
                            ios: 'calendar',
                            android: 'calendar_month',
                            web: 'calendar_month',
                          }
                    }
                    size={18}
                    tintColor={color}
                  />

                  <Text
                    style={{
                      color,
                      fontWeight: seleccionada
                        ? '700'
                        : '500',
                      fontSize: 13,
                    }}
                  >
                    {vista === 'semanal'
                      ? 'Semanal'
                      : 'Mensual'}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Navegación del calendario */}

          <View style={styles.navigation}>
            <Pressable
              onPress={vm.anterior}
              accessibilityRole="button"
              accessibilityLabel="Periodo anterior"
              style={styles.arrow}
            >
              <SymbolView
                name={{
                  ios: 'chevron.left',
                  android: 'chevron_left',
                  web: 'chevron_left',
                }}
                size={23}
                tintColor={theme.text}
              />
            </Pressable>

            <Text
              style={[
                styles.calendarTitle,
                { color: theme.text },
              ]}
            >
              {vm.tituloCalendario}
            </Text>

            <Pressable
              onPress={vm.siguiente}
              accessibilityRole="button"
              accessibilityLabel="Periodo siguiente"
              style={styles.arrow}
            >
              <SymbolView
                name={{
                  ios: 'chevron.right',
                  android: 'chevron_right',
                  web: 'chevron_right',
                }}
                size={23}
                tintColor={theme.text}
              />
            </Pressable>

            <Pressable
              onPress={vm.irHoy}
              style={styles.today}
              accessibilityRole="button"
            >
              <Text
                style={{
                  color: theme.primary,
                  fontWeight: '600',
                }}
              >
                Hoy
              </Text>
            </Pressable>
          </View>

          {/* Mensaje de creación */}

          {!!vm.mensaje && (
            <View
              style={[
                styles.message,
                {
                  backgroundColor: theme.card,
                  borderColor: theme.border,
                },
              ]}
            >
              <Text
                accessibilityRole="alert"
                style={{ color: theme.primary }}
              >
                {vm.mensaje}
              </Text>
            </View>
          )}

          {/* Calendario */}

          {vm.cargando ? (
            <View style={styles.loading}>
              <ActivityIndicator
                size="large"
                color={theme.primary}
              />

              <Text
                style={{ color: theme.textSecondary }}
              >
                Cargando eventos...
              </Text>
            </View>
          ) : vm.error ? (
            <View
              style={[
                styles.message,
                {
                  backgroundColor: theme.card,
                  borderColor: theme.border,
                },
              ]}
            >
              <Text
                accessibilityRole="alert"
                style={{
                  color: theme.danger,
                  lineHeight: 22,
                }}
              >
                {vm.error}
              </Text>

              <Pressable onPress={vm.refrescar}>
                <Text
                  style={{
                    color: theme.primary,
                    fontWeight: '600',
                  }}
                >
                  Volver a intentar
                </Text>
              </Pressable>
            </View>
          ) : (
            <CalendarioEventos
              dias={vm.dias}
              eventos={vm.eventos}
              vista={vm.vista}
              onSeleccionar={vm.setDiaSeleccionado}
            />
          )}

          {!vm.cargando && !vm.error && (
            <View style={styles.legend}>
              <View
                style={[
                  styles.dot,
                  {
                    backgroundColor: theme.primary,
                  },
                ]}
              />

              <Text
                style={{
                  color: theme.textSecondary,
                  fontSize: 12,
                }}
              >
                Día con eventos registrados
              </Text>
            </View>
          )}
        </View>
      </ScrollView>

      {/* Solo el líder puede crear eventos */}

      {vm.puedeCrear &&
        !vm.cargando &&
        !vm.error && (
          <Pressable
            onPress={vm.abrirFormulario}
            accessibilityRole="button"
            accessibilityLabel="Crear evento"
            disabled={vm.guardando}
            style={[
              styles.fab,
              {
                backgroundColor: theme.primary,
              },
            ]}
          >
            <SymbolView
              name={{
                ios: 'plus',
                android: 'add',
                web: 'add',
              }}
              size={23}
              tintColor={theme.onPrimary}
            />

            <Text
              style={{
                color: theme.onPrimary,
                fontWeight: '600',
              }}
            >
              Evento
            </Text>
          </Pressable>
        )}

      {vm.diaSeleccionado && (
        <EventoDetalle
          fecha={vm.diaSeleccionado}
          eventos={vm.eventosSeleccionados}
          onCerrar={() =>
            vm.setDiaSeleccionado(null)
          }
        />
      )}

      {vm.formularioVisible && (
        <FormularioEvento
          fechaInicial={vm.fechaActual}
          guardando={vm.guardando}
          error={vm.errorCrear}
          onCerrar={vm.cerrarFormulario}
          onGuardar={vm.crearEvento}
        />
      )}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },

  scroll: {
    alignItems: 'center',
    paddingBottom: 110,
  },

  content: {
    width: '100%',
    maxWidth: 700,
    paddingHorizontal: 14,
    paddingTop: 16,
    gap: 16,
  },

  projectName: {
    fontSize: 14,
    textAlign: 'center',
  },

  tabs: {
    flexDirection: 'row',
    borderRadius: 16,
    padding: 4,
    gap: 4,
  },

  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    minHeight: 42,
    gap: 7,
  },

  navigation: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },

  arrow: {
    padding: 8,
  },

  calendarTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },

  today: {
    paddingHorizontal: 8,
    paddingVertical: 10,
  },

  loading: {
    minHeight: 220,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
  },

  message: {
    padding: 16,
    borderWidth: 1,
    borderRadius: 14,
    gap: 12,
  },

  legend: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 5,
  },

  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },

  fab: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    minHeight: 54,
    borderRadius: 18,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    elevation: 6,
  },
});