import {
    useEffect,
    useRef,
    useState,
} from 'react';

import {
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';

import type {
    NativeStackScreenProps,
} from '@react-navigation/native-stack';

import type {
    RootStackParamList,
} from '@/navigation/types';

import { useTheme } from '@/theme/useTheme';

import {
    AvanceButton,
    AvanceEstado,
    AvancesLayout,
} from '../components/AvancesUI';

import {
    useEtapaDetalleViewModel,
} from '../viewmodels/useEtapaDetalleViewModel';

type Props = NativeStackScreenProps<
  RootStackParamList,
  'CrearAvance'
>;

export default function CrearAvanceScreen({
  navigation,
  route,
}: Props) {
  const theme = useTheme();

  const {
    idProyecto,
    idEtapa,
  } = route.params;

  const vm = useEtapaDetalleViewModel(
    idProyecto,
    idEtapa
  );

  const [comentario, setComentario] =
    useState('');

  const enviandoRef = useRef(false);

  useEffect(() => {
    return navigation.addListener(
      'beforeRemove',
      evento => {
        if (enviandoRef.current) {
          evento.preventDefault();
        }
      }
    );
  }, [navigation]);

  function volver() {
    if (enviandoRef.current || vm.guardando) {
      return;
    }

    navigation.goBack();
  }

  async function guardar() {
    if (
      enviandoRef.current ||
      !vm.puedeAgregar
    ) {
      return;
    }

    enviandoRef.current = true;

    try {
      const creado = await vm.crearAvance(
        comentario
      );

      if (creado) {
        enviandoRef.current = false;

        navigation.replace('AvanceExitoso', {
          idProyecto,
          idEtapa,
        });
      }

    } finally {
      enviandoRef.current = false;
    }
  }

  return (
    <AvancesLayout
      onBack={volver}

      footer={
        vm.etapa &&
        !vm.error &&
        (!vm.cargando || vm.guardando) ? (
          <View style={styles.buttons}>
            <View style={{ flex: 1 }}>
              <AvanceButton
                label="Cancelar"
                secondary
                disabled={vm.guardando}
                onPress={volver}
              />
            </View>

            <View style={{ flex: 1 }}>
              <AvanceButton
                label="Guardar"
                loading={vm.guardando}
                disabled={
                  !vm.puedeAgregar ||
                  !comentario.trim()
                }
                onPress={() => void guardar()}
              />
            </View>
          </View>
        ) : undefined
      }
    >
      {vm.cargando && !vm.guardando || vm.error ? (
        <AvanceEstado
          cargando={vm.cargando}
          error={vm.error}
          onRetry={vm.refrescar}
        />
      ) : vm.etapa ? (
        <>
          {/* ETAPA SELECCIONADA */}

          <View
            style={[
              styles.stage,
              {
                backgroundColor:
                  theme.backgroundSelected,

                borderColor: theme.border,
              },
            ]}
          >
            <Text
              style={[
                styles.stageName,
                { color: theme.text },
              ]}
            >
              Etapa #{vm.etapa.orden}:
              {' '}
              {vm.etapa.nombreEtapa}
            </Text>
          </View>

          {/* FORMULARIO */}

          <View style={styles.field}>
            <Text
              style={[
                styles.label,
                { color: theme.text },
              ]}
            >
              Descripción del avance:
            </Text>

            <TextInput
              value={comentario}
              onChangeText={valor => {
                setComentario(valor);
                vm.limpiarErrorCrear();
              }}
              placeholder="Describe el trabajo realizado durante esta etapa..."
              placeholderTextColor={theme.textSecondary}
              editable={
                !vm.guardando &&
                vm.puedeAgregar
              }
              multiline
              accessibilityLabel="Descripción del avance"
              style={[
                styles.input,
                {
                  backgroundColor: theme.card,
                  borderColor: theme.border,
                  color: theme.text,
                },
              ]}
            />
          </View>

          <Text
            style={{
              color: theme.textSecondary,
              fontSize: 13,
              lineHeight: 20,
            }}
          >
            Cada avance registrado aumenta en un
            20% el progreso de esta etapa.
          </Text>

          {!vm.puedeAgregar &&
            !vm.guardando && (
              <Text
                style={{
                  color: theme.primary,
                  fontWeight: '600',
                }}
              >
                Esta etapa ya está completada.
              </Text>
            )}

          {!!vm.errorCrear && (
            <Text
              accessibilityRole="alert"
              style={{
                color: theme.danger,
                lineHeight: 20,
              }}
            >
              {vm.errorCrear}
            </Text>
          )}
        </>
      ) : null}
    </AvancesLayout>
  );
}

const styles = StyleSheet.create({
  stage: {
    padding: 20,
    borderRadius: 22,
    borderWidth: 1,
  },

  stageName: {
    fontSize: 18,
    lineHeight: 26,
    fontWeight: '700',
  },

  field: {
    gap: 10,
  },

  label: {
    fontSize: 14,
    fontWeight: '600',
  },

  input: {
    minHeight: 160,
    borderWidth: 1,
    borderRadius: 18,
    padding: 16,
    fontSize: 14,
    lineHeight: 22,
    textAlignVertical: 'top',
  },

  buttons: {
    flexDirection: 'row',
    gap: 12,
  },
});