import {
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

import { useTheme } from '@/theme/useTheme';

import {
    ProjectPanel,
} from '@/features/projects/presentation/components/ProjectUI';

import {
    AvanceButton,
    AvanceEstado,
    AvancesLayout,
    BarraProgreso,
} from '../components/AvancesUI';

import {
    useEtapaDetalleViewModel,
} from '../viewmodels/useEtapaDetalleViewModel';

type Props = NativeStackScreenProps<
  RootStackParamList,
  'EtapaDetalle'
>;

function formatearFecha(
  valor: unknown
): string {

  if (
    typeof valor !== 'string' &&
    typeof valor !== 'number'
  ) {
    return 'Sin fecha';
  }

  const fecha =
    typeof valor === 'number'
      ? new Date(valor)
      : new Date(valor);

  if (Number.isNaN(fecha.getTime())) {
    return 'Fecha no disponible';
  }

  return fecha.toLocaleDateString(
    'es-CO',
    {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }
  );
}

export default function EtapaDetalleScreen({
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

  return (
    <AvancesLayout
      onBack={() => navigation.goBack()}

      footer={
        vm.etapa &&
        !vm.cargando &&
        !vm.error ? (
          <AvanceButton
            label={
              vm.puedeAgregar
                ? 'Agregar avance'
                : 'Etapa completada'
            }
            disabled={!vm.puedeAgregar}
            onPress={() =>
              navigation.push('CrearAvance', {
                idProyecto,
                idEtapa,
              })
            }
          />
        ) : undefined
      }
    >
      {vm.cargando || vm.error ? (
        <AvanceEstado
          cargando={vm.cargando}
          error={vm.error}
          onRetry={vm.refrescar}
        />
      ) : vm.etapa ? (
        <>
          {/* INFORMACIÓN DE LA ETAPA */}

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

            <BarraProgreso
              progreso={vm.progreso}
              grande
            />
          </View>

          <ProjectPanel>
            <Text
              style={[
                styles.heading,
                { color: theme.text },
              ]}
            >
              Progreso de la etapa
            </Text>

            <Text
              style={{
                color: theme.textSecondary,
                lineHeight: 22,
              }}
            >
              Se han registrado {vm.avances.length}
              {' '}de los 5 avances requeridos para
              completar esta etapa.
            </Text>
          </ProjectPanel>

          {/* LISTA DE AVANCES */}

          <Text
            style={[
              styles.heading,
              { color: theme.text },
            ]}
          >
            Avances registrados:
          </Text>

          {vm.avances.length === 0 ? (
            <ProjectPanel>
              <Text
                style={{
                  color: theme.textSecondary,
                  textAlign: 'center',
                }}
              >
                Todavía no hay avances registrados.
              </Text>
            </ProjectPanel>
          ) : (
            vm.avances.map((avance, indice) => (
              <ProjectPanel
                key={String(
                  avance['_id'] ??
                  avance['id_avance'] ??
                  indice
                )}
              >
                <Text
                  style={{
                    color: theme.primary,
                    fontSize: 13,
                    fontWeight: '600',
                  }}
                >
                  Avance #{indice + 1}
                </Text>

                <Text
                  style={[
                    styles.comment,
                    { color: theme.text },
                  ]}
                >
                  {String(avance['comentario'] ?? '')}
                </Text>

                <Text
                  style={{
                    color: theme.textSecondary,
                    fontSize: 12,
                  }}
                >
                  Fecha: {
                    formatearFecha(avance['fecha'])
                  }
                </Text>
              </ProjectPanel>
            ))
          )}
        </>
      ) : null}
    </AvancesLayout>
  );
}

const styles = StyleSheet.create({
  stage: {
    padding: 24,
    borderRadius: 24,
    borderWidth: 1,
    gap: 20,
  },

  stageName: {
    fontSize: 24,
    lineHeight: 32,
    fontWeight: '700',
  },

  heading: {
    fontSize: 18,
    fontWeight: '700',
  },

  comment: {
    fontSize: 15,
    lineHeight: 23,
  },
});