import { useState } from 'react';

import {
    Modal,
    Pressable,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';

import { SymbolView } from 'expo-symbols';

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
    useAvancesProyectoViewModel,
} from '../viewmodels/useAvancesProyectoViewModel';

type Props = NativeStackScreenProps<
  RootStackParamList,
  'AvancesProyecto'
>;

export default function AvancesProyectoScreen({
  route,
  navigation,
}: Props) {
  const theme = useTheme();

  const { idProyecto } = route.params;

  const vm = useAvancesProyectoViewModel(idProyecto);

  const [formularioVisible, setFormularioVisible] =
    useState(false);

  const [nombreEtapa, setNombreEtapa] =
    useState('');

  function abrirFormulario() {
    setNombreEtapa('');
    vm.limpiarErrorCrear();
    setFormularioVisible(true);
  }

  function cerrarFormulario() {
    if (vm.guardando) return;

    setFormularioVisible(false);
  }

  async function guardarEtapa() {
    const creada = await vm.crearEtapa(nombreEtapa);

    if (creada) {
      setFormularioVisible(false);
      setNombreEtapa('');
    }
  }

  return (
    <AvancesLayout
      onBack={() => navigation.goBack()}

      footer={
        vm.puedeCrear &&
        !vm.cargando &&
        !vm.error ? (
          <AvanceButton
            label="Crear nueva etapa"
            onPress={abrirFormulario}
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
      ) : vm.proyecto ? (
        <>
          {/* INFORMACIÓN DEL PROYECTO */}

          <View
            style={[
              styles.project,
              {
                backgroundColor:
                  theme.backgroundSelected,

                borderColor: theme.border,
              },
            ]}
          >
            <View
              style={[
                styles.projectIcon,
                {
                  backgroundColor: theme.card,
                },
              ]}
            >
              <SymbolView
                name={{
                  ios: 'graduationcap',
                  android: 'school',
                  web: 'school',
                }}
                size={36}
                tintColor={theme.primary}
              />
            </View>

            <Text
              style={[
                styles.projectName,
                { color: theme.text },
              ]}
            >
              {vm.proyecto.nombre}
            </Text>

            <View style={styles.row}>
              <Text
                style={{
                  color: theme.textSecondary,
                  flex: 1,
                }}
              >
                {vm.proyecto.integrantes.length} integrantes
              </Text>

              <Text
                style={{
                  color: theme.textSecondary,
                  flex: 1,
                }}
              >
                {vm.proyecto.vacantes} vacantes
              </Text>
            </View>

            <Text
              style={{ color: theme.textSecondary }}
            >
              Líder: {vm.proyecto.lider}
            </Text>

            <Text
              style={{ color: theme.textSecondary }}
            >
              {vm.proyecto.categoria}
            </Text>

            <BarraProgreso
              progreso={vm.progresoGeneral}
            />
          </View>

          {/* ETAPAS */}

          <Text
            style={[
              styles.heading,
              { color: theme.text },
            ]}
          >
            Etapas del proyecto
          </Text>

          {vm.etapas.length === 0 ? (
            <ProjectPanel>
              <Text
                style={{
                  color: theme.textSecondary,
                  textAlign: 'center',
                }}
              >
                Todavía no hay etapas registradas.
              </Text>
            </ProjectPanel>
          ) : (
            vm.etapas.map(etapa => (
              <Pressable
                key={etapa.idEtapa}
                accessibilityRole="button"
                accessibilityLabel={
                  `Abrir etapa ${etapa.orden}`
                }
                onPress={() =>
                  navigation.push('EtapaDetalle', {
                    idProyecto,
                    idEtapa: etapa.idEtapa,
                  })
                }
              >
                <ProjectPanel>
                  <View style={styles.row}>
                    <Text
                      style={{
                        color: theme.primary,
                        fontSize: 13,
                        fontWeight: '600',
                        flex: 1,
                      }}
                    >
                      Etapa #{etapa.orden}
                    </Text>

                    <SymbolView
                      name={{
                        ios: 'chevron.right',
                        android: 'chevron_right',
                        web: 'chevron_right',
                      }}
                      size={20}
                      tintColor={theme.primary}
                    />
                  </View>

                  <Text
                    style={[
                      styles.stageName,
                      { color: theme.text },
                    ]}
                  >
                    Etiqueta: {etapa.nombreEtapa}
                  </Text>

                  <BarraProgreso
                    progreso={etapa.progreso}
                  />

                  <Text
                    style={{
                      color: theme.textSecondary,
                      fontSize: 12,
                    }}
                  >
                    {etapa.cantidadAvances} de 5 avances
                  </Text>
                </ProjectPanel>
              </Pressable>
            ))
          )}
        </>
      ) : null}

      {/* FORMULARIO CREAR ETAPA */}

      <Modal
        visible={formularioVisible}
        transparent
        animationType="fade"
        onRequestClose={cerrarFormulario}
      >
        <View style={styles.overlay}>
          <View
            style={[
              styles.dialog,
              { backgroundColor: theme.card },
            ]}
          >
            <Text
              style={[
                styles.heading,
                { color: theme.text },
              ]}
            >
              Crear nueva etapa
            </Text>

            <Text
              style={{
                color: theme.text,
                fontWeight: '600',
              }}
            >
              Etiqueta
            </Text>

            <TextInput
              value={nombreEtapa}
              onChangeText={setNombreEtapa}
              placeholder="Nombre de la etapa"
              placeholderTextColor={theme.textSecondary}
              editable={!vm.guardando}
              accessibilityLabel="Nombre de la etapa"
              style={[
                styles.input,
                {
                  backgroundColor: theme.cardTint,
                  borderColor: theme.border,
                  color: theme.text,
                },
              ]}
            />

            {!!vm.errorCrear && (
              <Text
                accessibilityRole="alert"
                style={{ color: theme.danger }}
              >
                {vm.errorCrear}
              </Text>
            )}

            <AvanceButton
              label="Guardar"
              loading={vm.guardando}
              onPress={() => void guardarEtapa()}
            />

            <AvanceButton
              label="Cancelar"
              secondary
              disabled={vm.guardando}
              onPress={cerrarFormulario}
            />
          </View>
        </View>
      </Modal>
    </AvancesLayout>
  );
}

const styles = StyleSheet.create({
  project: {
    padding: 22,
    borderRadius: 24,
    borderWidth: 1,
    gap: 12,
  },

  projectIcon: {
    width: 66,
    height: 66,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },

  projectName: {
    fontSize: 24,
    fontWeight: '700',
  },

  heading: {
    fontSize: 19,
    fontWeight: '700',
  },

  stageName: {
    fontSize: 18,
    fontWeight: '600',
    lineHeight: 25,
  },

  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  overlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: 'rgba(0,0,0,0.4)',
  },

  dialog: {
    width: '100%',
    maxWidth: 440,
    borderRadius: 24,
    padding: 24,
    gap: 18,
  },

  input: {
    minHeight: 52,
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    fontSize: 14,
  },
});