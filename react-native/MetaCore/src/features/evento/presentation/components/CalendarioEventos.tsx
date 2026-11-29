import {
    Pressable,
    StyleSheet,
    Text,
    View,
} from 'react-native';

import { useTheme } from '@/theme/useTheme';

import type { Evento } from '../../domain/entities/Evento';

import {
    DIAS_SEMANA,
    mismoDia,
    obtenerEventosDelDia,
    type DiaCalendario,
    type VistaCalendario,
} from '../../domain/services/CalendarioService';

interface Props {
  dias: DiaCalendario[];
  eventos: Evento[];
  vista: VistaCalendario;
  onSeleccionar: (fecha: Date) => void;
}

export default function CalendarioEventos({
  dias,
  eventos,
  vista,
  onSeleccionar,
}: Props) {
  const theme = useTheme();

  const hoy = new Date();

  const semanas = Array.from(
    { length: Math.ceil(dias.length / 7) },
    (_, indice) =>
      dias.slice(indice * 7, indice * 7 + 7)
  );

  return (
    <View style={styles.calendar}>

      {/* Encabezados de los días */}

      <View style={styles.row}>
        {DIAS_SEMANA.map((dia, indice) => (
          <View key={indice} style={styles.column}>
            <Text
              style={[
                styles.weekday,
                { color: theme.textSecondary },
              ]}
            >
              {dia}
            </Text>
          </View>
        ))}
      </View>

      {/* Semanas del calendario */}

      {semanas.map((semana, indiceSemana) => (
        <View
          key={indiceSemana}
          style={styles.row}
        >
          {semana.map(dia => {
            const fecha = dia.fecha;

            if (
              vista === 'mensual' &&
              !dia.perteneceAlMes
            ) {
              return (
                <View
                  key={fecha.getTime()}
                  style={styles.column}
                >
                  <View style={styles.emptyDay} />
                </View>
              );
            }

            const esHoy = mismoDia(fecha, hoy);

            const eventosDia =
              obtenerEventosDelDia(eventos, fecha);

            return (
              <View
                key={fecha.getTime()}
                style={styles.column}
              >
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={
                    `${fecha.toLocaleDateString('es-CO')}, ` +
                    `${eventosDia.length} eventos`
                  }
                  onPress={() => onSeleccionar(fecha)}
                  style={[
                    styles.day,
                    vista === 'semanal' && styles.weeklyDay,
                    {
                      backgroundColor: esHoy
                        ? theme.backgroundSelected
                        : theme.cardTint,

                      borderColor: esHoy
                        ? theme.primary
                        : theme.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.dayNumber,
                      {
                        color: esHoy
                          ? theme.primary
                          : theme.text,

                        fontWeight: esHoy
                          ? '700'
                          : '400',
                      },
                    ]}
                  >
                    {fecha.getDate()}
                  </Text>

                  {eventosDia.length > 0 && (
                    <View style={styles.indicators}>
                      {eventosDia.slice(0, 3).map(evento => (
                        <View
                          key={evento.robleId}
                          style={[
                            styles.dot,
                            {
                              backgroundColor: theme.primary,
                            },
                          ]}
                        />
                      ))}
                    </View>
                  )}

                  {vista === 'mensual' &&
                    eventosDia.length > 3 && (
                    <Text
                      style={{
                        color: theme.primary,
                        fontSize: 10,
                      }}
                    >
                      +{eventosDia.length - 3}
                    </Text>
                  )}

                  {vista === 'semanal' &&
                    eventosDia.length > 0 && (
                    <View style={styles.weeklyEvents}>
                      {eventosDia.slice(0, 3).map(evento => (
                        <View
                          key={evento.robleId}
                          style={[
                            styles.eventLabel,
                            {
                              backgroundColor:
                                theme.backgroundSelected,
                            },
                          ]}
                        >
                          <Text
                            numberOfLines={2}
                            style={{
                              color: theme.primary,
                              fontSize: 10,
                            }}
                          >
                            {evento.nombre}
                          </Text>
                        </View>
                      ))}

                      {eventosDia.length > 3 && (
                        <Text
                          style={{
                            color: theme.primary,
                            fontSize: 10,
                          }}
                        >
                          +{eventosDia.length - 3}
                        </Text>
                      )}
                    </View>
                  )}
                </Pressable>
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  calendar: {
    gap: 5,
  },

  row: {
    flexDirection: 'row',
    gap: 5,
  },

  column: {
    flex: 1,
    minWidth: 0,
  },

  weekday: {
    textAlign: 'center',
    fontWeight: '600',
    fontSize: 13,
    paddingVertical: 10,
  },

  emptyDay: {
    aspectRatio: 1,
  },

  day: {
    aspectRatio: 1,
    borderRadius: 9,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },

  weeklyDay: {
    aspectRatio: undefined,
    minHeight: 240,
    padding: 4,
    paddingTop: 12,
    justifyContent: 'flex-start',
  },

  dayNumber: {
    fontSize: 14,
  },

  indicators: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 3,
  },

  dot: {
    width: 5,
    height: 5,
    borderRadius: 3,
  },

  weeklyEvents: {
    width: '100%',
    gap: 5,
    marginTop: 8,
  },

  eventLabel: {
    width: '100%',
    borderRadius: 5,
    padding: 4,
  },
});