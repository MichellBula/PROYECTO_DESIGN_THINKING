import { AppScrollView } from '@/core/components/ui/app-scroll-view';

import {
  ProjectPanel,
  ProjectTag,
} from '@/features/projects/presentation/components/ProjectUI';

import type {
  MiProyecto,
} from '../../domain/entities/MiProyecto';

import {
  useMisProyectosViewModel,
} from '../viewmodels/useMisProyectosViewModel';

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

import { SymbolView } from 'expo-symbols';

import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

function MyProjectCard({
  proyecto,
}: {
  proyecto: MiProyecto;
}) {
  const theme = useTheme();

  const navigation =
    useNavigation<
      NativeStackNavigationProp<RootStackParamList>
    >();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Abrir ${proyecto.nombre}`}
      onPress={() =>
        navigation.push('MiProyectoDetalle', {
          id: String(proyecto.idProyecto),
        })
      }
    >
      <ProjectPanel>
        <View style={styles.cardHeading}>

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
              size={30}
              tintColor={theme.primary}
            />
          </View>

          <View style={{ flex: 1, gap: 3 }}>
            <Text
              style={[
                styles.projectName,
                { color: theme.text },
              ]}
            >
              {proyecto.nombre}
            </Text>

            <Text
              style={{
                color: theme.textSecondary,
                fontSize: 11,
              }}
            >
              {proyecto.categoria}
            </Text>
          </View>

          <SymbolView
            name={{
              ios: 'chevron.right',
              android: 'chevron_right',
              web: 'chevron_right',
            }}
            size={23}
            tintColor={theme.primary}
          />
        </View>

        <ProjectTag
          label={`${proyecto.integrantes.length} integrantes`}
        />

        <Text
          style={{
            color: theme.textSecondary,
            fontSize: 12,
          }}
        >
          Rol: {proyecto.miRol}
        </Text>

        <View style={styles.progressHeader}>
          <Text
            style={{
              color: theme.textSecondary,
              fontSize: 12,
            }}
          >
            Progreso:
          </Text>

          <Text
            style={{
              color: theme.primary,
              fontSize: 12,
              fontWeight: '700',
            }}
          >
            {proyecto.progreso === null
              ? 'Sin datos'
              : `${proyecto.progreso}%`}
          </Text>
        </View>

        <View
          style={[
            styles.progressTrack,
            {
              backgroundColor:
                theme.backgroundSelected,
            },
          ]}
        >
          <View
            style={[
              styles.progressFill,
              {
                backgroundColor: theme.primary,
                width: `${proyecto.progreso ?? 0}%`,
              },
            ]}
          />
        </View>
      </ProjectPanel>
    </Pressable>
  );
}

export default function MisProyectosScreen() {
  const theme = useTheme();

  const { isDark } = useThemeSettings();

  const vm = useMisProyectosViewModel();

  return (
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
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.scroll}
      >
        <View style={styles.content}>

          <Text
            style={[
              styles.title,
              { color: theme.text },
            ]}
          >
            Mis proyectos
          </Text>

          <View
            style={[
              styles.searchCard,
              {
                backgroundColor: theme.card,
                borderColor: theme.border,
              },
            ]}
          >
            <SymbolView
              name={{
                ios: 'magnifyingglass',
                android: 'search',
                web: 'search',
              }}
              size={22}
              tintColor={theme.primary}
            />

            <TextInput
              value={vm.query}
              onChangeText={vm.setQuery}
              placeholder="Buscar por nombre o categoría"
              placeholderTextColor={theme.textSecondary}
              accessibilityLabel="Buscar en mis proyectos"
              style={[
                styles.search,
                { color: theme.text },
              ]}
            />

            {!!vm.query && (
              <Pressable
                onPress={() => vm.setQuery('')}
                accessibilityLabel="Limpiar búsqueda"
              >
                <SymbolView
                  name={{
                    ios: 'xmark.circle.fill',
                    android: 'cancel',
                    web: 'cancel',
                  }}
                  size={20}
                  tintColor={theme.icon}
                />
              </Pressable>
            )}
          </View>

          {vm.cargando ? (
            <ProjectPanel>
              <ActivityIndicator
                color={theme.primary}
              />

              <Text
                style={{
                  color: theme.textSecondary,
                  textAlign: 'center',
                }}
              >
                Cargando proyectos...
              </Text>
            </ProjectPanel>

          ) : vm.error ? (
            <ProjectPanel>
              <Text style={{ color: theme.danger }}>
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
            </ProjectPanel>

          ) : vm.proyectos.length > 0 ? (
            vm.proyectos.map(proyecto => (
              <MyProjectCard
                key={proyecto.idProyecto}
                proyecto={proyecto}
              />
            ))

          ) : (
            <ProjectPanel>
              <Text
                style={{
                  color: theme.textSecondary,
                  textAlign: 'center',
                }}
              >
                No encontramos proyectos en los que
                participes con ese criterio.
              </Text>
            </ProjectPanel>
          )}

        </View>
      </AppScrollView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  scroll: {
    alignItems: 'center',
    paddingBottom: 32,
  },

  content: {
    width: '100%',
    maxWidth: 640,
    paddingHorizontal: 24,
    paddingTop: 20,
    gap: 18,
  },

  title: {
    fontSize: 24,
    fontWeight: '700',
    lineHeight: 34,
  },

  searchCard: {
    borderWidth: 1,
    borderRadius: 24,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    minHeight: 62,
    gap: 12,
  },

  search: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 10,
  },

  cardHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  projectIcon: {
    width: 54,
    height: 54,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },

  projectName: {
    fontSize: 17,
    fontWeight: '700',
  },

  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  progressTrack: {
    height: 7,
    borderRadius: 5,
    overflow: 'hidden',
  },

  progressFill: {
    height: '100%',
    borderRadius: 5,
  },
});