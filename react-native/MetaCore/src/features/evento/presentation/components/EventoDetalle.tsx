import {
    Modal,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';

import { useTheme } from '@/theme/useTheme';

import type { Evento } from '../../domain/entities/Evento';

interface Props {
  fecha: Date;
  eventos: Evento[];
  onCerrar: () => void;
}

function formatearFecha(fecha: Date): string {
  return fecha.toLocaleString('es-CO', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

export default function EventoDetalle({
  fecha,
  eventos,
  onCerrar,
}: Props) {
  const theme = useTheme();

  return (
    <Modal
      visible
      transparent
      animationType="slide"
      onRequestClose={onCerrar}
    >
      <View style={styles.overlay}>

        <Pressable
          style={styles.backdrop}
          onPress={onCerrar}
          accessibilityLabel="Cerrar detalle"
        />

        <SafeAreaView
          edges={['bottom']}
          style={[
            styles.sheet,
            {
              backgroundColor: theme.card,
            },
          ]}
        >
          <View
            style={[
              styles.handle,
              { backgroundColor: theme.border },
            ]}
          />

          <Text
            style={[
              styles.title,
              { color: theme.text },
            ]}
          >
            Eventos del día
          </Text>

          <Text
            style={{
              color: theme.textSecondary,
              textAlign: 'center',
            }}
          >
            {fecha.toLocaleDateString('es-CO', {
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })}
          </Text>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.content}
          >
            {eventos.length === 0 ? (
              <Text
                style={{
                  color: theme.textSecondary,
                  textAlign: 'center',
                  paddingVertical: 20,
                }}
              >
                No hay eventos registrados para este día.
              </Text>
            ) : (
              eventos.map(evento => (
                <View
                  key={evento.robleId}
                  style={[
                    styles.event,
                    {
                      borderBottomColor: theme.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.eventName,
                      { color: theme.text },
                    ]}
                  >
                    {evento.nombre}
                  </Text>

                  <Text
                    style={{
                      color: theme.primary,
                      fontWeight: '600',
                    }}
                  >
                    {evento.tipoEvento}
                  </Text>

                  <Text
                    style={{
                      color: theme.textSecondary,
                      lineHeight: 22,
                    }}
                  >
                    {evento.descripcion}
                  </Text>

                  <Text
                    style={{
                      color: theme.textSecondary,
                      fontSize: 12,
                    }}
                  >
                    Inicio: {formatearFecha(evento.fechaInicio)}
                  </Text>

                  <Text
                    style={{
                      color: theme.textSecondary,
                      fontSize: 12,
                    }}
                  >
                    Fin: {formatearFecha(evento.fechaFinal)}
                  </Text>
                </View>
              ))
            )}
          </ScrollView>

          <Pressable
            onPress={onCerrar}
            accessibilityRole="button"
            style={[
              styles.button,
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
              Cerrar
            </Text>
          </Pressable>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.4)',
  },

  backdrop: {
    flex: 1,
  },

  sheet: {
    width: '100%',
    maxWidth: 640,
    maxHeight: '80%',
    alignSelf: 'center',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    gap: 12,
  },

  handle: {
    width: 40,
    height: 5,
    borderRadius: 3,
    alignSelf: 'center',
  },

  title: {
    fontSize: 20,
    fontWeight: '700',
    textAlign: 'center',
  },

  content: {
    gap: 14,
    paddingVertical: 10,
  },

  event: {
    gap: 7,
    borderBottomWidth: 1,
    paddingBottom: 16,
  },

  eventName: {
    fontSize: 17,
    fontWeight: '700',
  },

  button: {
    minHeight: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
});