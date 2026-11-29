import { useState } from 'react';

import {
    ActivityIndicator,
    KeyboardAvoidingView,
    Modal,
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

import { useTheme } from '@/theme/useTheme';

import type {
    CrearEventoInput,
} from '../../domain/entities/Evento';

interface Props {
  fechaInicial: Date;
  guardando: boolean;
  error: string;
  onCerrar: () => void;

  onGuardar: (
    datos: Omit<CrearEventoInput, 'idProyecto'>
  ) => Promise<void>;
}

function formatearDia(fecha: Date): string {
  const year = fecha.getFullYear();

  const month = String(
    fecha.getMonth() + 1
  ).padStart(2, '0');

  const day = String(
    fecha.getDate()
  ).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

// Convertir fecha y hora locales a Date.

function construirFecha(
  fecha: string,
  hora: string
): Date | null {

  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(fecha) ||
    !/^\d{2}:\d{2}$/.test(hora)
  ) {
    return null;
  }

  const [year, month, day] =
    fecha.split('-').map(Number);

  const [hours, minutes] =
    hora.split(':').map(Number);

  if (
    year < 1000 ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31 ||
    hours > 23 ||
    minutes > 59
  ) {
    return null;
  }

  const resultado = new Date(
    year,
    month - 1,
    day,
    hours,
    minutes,
    0,
    0
  );

  if (
    resultado.getFullYear() !== year ||
    resultado.getMonth() !== month - 1 ||
    resultado.getDate() !== day ||
    resultado.getHours() !== hours ||
    resultado.getMinutes() !== minutes
  ) {
    return null;
  }

  return resultado;
}

function Campo({
  label,
  ...props
}: TextInputProps & {
  label: string;
}) {
  const theme = useTheme();

  return (
    <View style={styles.field}>
      <Text
        style={[
          styles.label,
          { color: theme.text },
        ]}
      >
        {label}
      </Text>

      <TextInput
        placeholderTextColor={theme.textSecondary}
        accessibilityLabel={label}
        style={[
          styles.input,
          props.multiline && styles.multiline,
          {
            backgroundColor: theme.cardTint,
            borderColor: theme.border,
            color: theme.text,
          },
        ]}
        {...props}
      />
    </View>
  );
}

export default function FormularioEvento({
  fechaInicial,
  guardando,
  error,
  onCerrar,
  onGuardar,
}: Props) {
  const theme = useTheme();

  const [nombre, setNombre] = useState('');
  const [tipo, setTipo] = useState('');
  const [descripcion, setDescripcion] = useState('');

  const [fechaInicio, setFechaInicio] =
    useState(formatearDia(fechaInicial));

  const [fechaFinal, setFechaFinal] =
    useState(formatearDia(fechaInicial));

  const [horaInicio, setHoraInicio] =
    useState('');

  const [horaFinal, setHoraFinal] =
    useState('');

  const [errorLocal, setErrorLocal] =
    useState('');

  async function guardar() {
    if (guardando) return;

    setErrorLocal('');

    if (
      !nombre.trim() ||
      !tipo.trim() ||
      !descripcion.trim()
    ) {
      setErrorLocal(
        'Completa el nombre, tipo y descripción.'
      );

      return;
    }

    const inicio = construirFecha(
      fechaInicio.trim(),
      horaInicio.trim()
    );

    const fin = construirFecha(
      fechaFinal.trim(),
      horaFinal.trim()
    );

    if (!inicio || !fin) {
      setErrorLocal(
        'Ingresa fechas y horas válidas.'
      );

      return;
    }

    if (fin.getTime() < inicio.getTime()) {
      setErrorLocal(
        'La fecha final no puede ser anterior a la inicial.'
      );

      return;
    }

    await onGuardar({
      nombre: nombre.trim(),
      tipoEvento: tipo.trim(),
      descripcion: descripcion.trim(),
      fechaInicio: inicio,
      fechaFinal: fin,
    });
  }

  const mensajeError = errorLocal || error;

  return (
    <Modal
      visible
      transparent
      animationType="fade"
      onRequestClose={() => {
        if (!guardando) onCerrar();
      }}
    >
      <KeyboardAvoidingView
        behavior={
          Platform.OS === 'ios'
            ? 'padding'
            : undefined
        }
        style={styles.overlay}
      >
        <SafeAreaView
          style={[
            styles.dialog,
            {
              backgroundColor: theme.card,
            },
          ]}
        >
          <Text
            style={[
              styles.title,
              { color: theme.text },
            ]}
          >
            Crear evento
          </Text>

          <ScrollView
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.form}
          >
            <Campo
              label="Nombre del evento"
              placeholder="Ingresa el nombre"
              value={nombre}
              onChangeText={setNombre}
              editable={!guardando}
            />

            <Campo
              label="Tipo de evento"
              placeholder="Ingresa el tipo"
              value={tipo}
              onChangeText={setTipo}
              editable={!guardando}
            />

            <Campo
              label="Descripción"
              placeholder="Describe el evento"
              value={descripcion}
              onChangeText={setDescripcion}
              multiline
              editable={!guardando}
            />

            <Text
              style={[
                styles.section,
                { color: theme.text },
              ]}
            >
              Inicio del evento
            </Text>

            <View style={styles.row}>
              <View style={styles.column}>
                <Campo
                  label="Fecha inicial"
                  placeholder="AAAA-MM-DD"
                  value={fechaInicio}
                  onChangeText={setFechaInicio}
                  editable={!guardando}
                />
              </View>

              <View style={styles.column}>
                <Campo
                  label="Hora inicial"
                  placeholder="HH:MM"
                  value={horaInicio}
                  onChangeText={setHoraInicio}
                  editable={!guardando}
                />
              </View>
            </View>

            <Text
              style={[
                styles.section,
                { color: theme.text },
              ]}
            >
              Finalización del evento
            </Text>

            <View style={styles.row}>
              <View style={styles.column}>
                <Campo
                  label="Fecha final"
                  placeholder="AAAA-MM-DD"
                  value={fechaFinal}
                  onChangeText={setFechaFinal}
                  editable={!guardando}
                />
              </View>

              <View style={styles.column}>
                <Campo
                  label="Hora final"
                  placeholder="HH:MM"
                  value={horaFinal}
                  onChangeText={setHoraFinal}
                  editable={!guardando}
                />
              </View>
            </View>

            <Text
              style={{
                color: theme.textSecondary,
                fontSize: 12,
                lineHeight: 18,
              }}
            >
              Utiliza el formato AAAA-MM-DD para las fechas
              y HH:MM en horario de 24 horas.
            </Text>

            {!!mensajeError && (
              <Text
                accessibilityRole="alert"
                style={{
                  color: theme.danger,
                  lineHeight: 20,
                }}
              >
                {mensajeError}
              </Text>
            )}
          </ScrollView>

          <View style={styles.row}>
            <Pressable
              disabled={guardando}
              onPress={onCerrar}
              accessibilityRole="button"
              style={[
                styles.button,
                {
                  borderColor: theme.border,
                  opacity: guardando ? 0.5 : 1,
                },
              ]}
            >
              <Text style={{ color: theme.textSecondary }}>
                Cancelar
              </Text>
            </Pressable>

            <Pressable
              disabled={guardando}
              onPress={() => void guardar()}
              accessibilityRole="button"
              style={[
                styles.button,
                {
                  backgroundColor: theme.primary,
                  borderColor: theme.primary,
                  opacity: guardando ? 0.5 : 1,
                },
              ]}
            >
              {guardando ? (
                <ActivityIndicator color={theme.onPrimary} />
              ) : (
                <Text
                  style={{
                    color: theme.onPrimary,
                    fontWeight: '600',
                  }}
                >
                  Crear evento
                </Text>
              )}
            </Pressable>
          </View>
        </SafeAreaView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.45)',
    padding: 18,
  },

  dialog: {
    width: '100%',
    maxWidth: 480,
    maxHeight: '94%',
    borderRadius: 24,
    padding: 22,
    gap: 16,
  },

  title: {
    fontSize: 23,
    fontWeight: '700',
    textAlign: 'center',
  },

  form: {
    gap: 15,
    paddingVertical: 5,
  },

  field: {
    gap: 7,
  },

  label: {
    fontSize: 13,
    fontWeight: '600',
  },

  input: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },

  multiline: {
    minHeight: 100,
    textAlignVertical: 'top',
  },

  section: {
    fontSize: 15,
    fontWeight: '700',
  },

  row: {
    flexDirection: 'row',
    gap: 12,
  },

  column: {
    flex: 1,
    minWidth: 0,
  },

  button: {
    flex: 1,
    minHeight: 46,
    borderWidth: 1,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
});