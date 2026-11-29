import { AppScrollView } from '@/core/components/ui/app-scroll-view';

import { useDI } from '@/core/di/DIProvider';
import { TOKENS } from '@/core/di/tokens';

import { useAuth } from '@/features/auth/presentation/hooks/useAuth';

import { getDemoProgress } from '@/features/collaboration/data/demo-members';
import { useCollaboration } from '@/features/collaboration/presentation/context/CollaborationContext';

import type { ProyectoPerfil } from '@/features/profile/domain/entities/Perfil';
import type { DemoProject } from '@/features/projects/domain/entities/DemoProject';

import { matchesProject } from '@/features/projects/domain/services/ProjectRules';

import {
  ProjectIcon,
  ProjectPanel,
  ProjectTag,
} from '@/features/projects/presentation/components/ProjectUI';

import { useDemoProjects } from '@/features/projects/presentation/context/ProjectsContext';

import type { RootStackParamList } from '@/navigation/types';

import { BackgroundGradients } from '@/theme/theme';
import { useTheme, useThemeSettings } from '@/theme/useTheme';

import {
  useFocusEffect,
  useNavigation,
} from '@react-navigation/native';

import type {
  NativeStackNavigationProp,
} from '@react-navigation/native-stack';

import { LinearGradient } from 'expo-linear-gradient';
import { SymbolView } from 'expo-symbols';

import {
  useCallback,
  useMemo,
  useState,
} from 'react';

import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

// Tarjeta de proyectos reales.

function ProyectoRealCard({
  proyecto,
}: {
  proyecto: ProyectoPerfil;
}) {
  const theme = useTheme();

  const navigation =
    useNavigation<
      NativeStackNavigationProp<RootStackParamList>
    >();

  return (
    <ProjectPanel>
      <Text
        style={[
          styles.projectName,
          { color: theme.text },
        ]}
      >
        {proyecto.nombre}
      </Text>

      <ProjectTag
        label={proyecto.rol ?? 'Integrante'}
      />

      {!!proyecto.descripcion && (
        <Text
          numberOfLines={3}
          style={{
            color: theme.textSecondary,
            lineHeight: 20,
          }}
        >
          {proyecto.descripcion}
        </Text>
      )}

      <Pressable
        accessibilityRole="button"
        onPress={() =>
          navigation.push('EventosProyecto', {
            idProyecto: proyecto.idProyecto,
            nombreProyecto: proyecto.nombre,
          })
        }
        style={[
          styles.eventButton,
          {
            backgroundColor: theme.primary,
          },
        ]}
      >
        <SymbolView
          name={{
            ios: 'calendar',
            android: 'calendar_month',
            web: 'calendar_month',
          }}
          size={20}
          tintColor={theme.onPrimary}
        />

        <Text
          style={{
            color: theme.onPrimary,
            fontWeight: '600',
          }}
        >
          Eventos
        </Text>
      </Pressable>
    </ProjectPanel>
  );
}

// Tarjeta original de demostración.

function MyProjectCard({
  project,
  userId,
  memberRole,
  memberCount,
}: {
  project: DemoProject;
  userId: string;
  memberRole: string;
  memberCount: number;
}) {
  const theme = useTheme();

  const navigation =
    useNavigation<
      NativeStackNavigationProp<RootStackParamList>
    >();

  const progress = getDemoProgress(project.id);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Abrir ${project.name}`}
      onPress={() =>
        navigation.push('MiProyectoDetalle', {
          id: project.id,
        })
      }
    >
      <ProjectPanel>
        <View style={styles.cardHeading}>
          <ProjectIcon
            project={project}
            size={54}
          />

          <View style={{ flex: 1, gap: 3 }}>
            <Text
              style={[
                styles.projectName,
                { color: theme.text },
              ]}
            >
              {project.name}
            </Text>

            <Text
              style={{
                color: theme.textSecondary,
                fontSize: 11,
              }}
            >
              {project.category}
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
          label={`${memberCount} integrantes`}
        />

        <Text
          style={{
            color: theme.textSecondary,
            fontSize: 12,
          }}
        >
          Rol: {
            project.leaderId === userId
              ? 'Líder'
              : memberRole
          }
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
            {progress}%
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
                width: `${progress}%`,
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

  const { projects, currentUser } = useDemoProjects();

  const { membersFor } = useCollaboration();

  const { usuarioAutenticado } = useAuth();

  const container = useDI();

  const perfilRepository = container.resolve(
    TOKENS.PerfilRepository
  );

  const idAutenticador =
    usuarioAutenticado?.userId;

  const [query, setQuery] = useState('');

  const [proyectosReales, setProyectosReales] =
    useState<ProyectoPerfil[]>([]);

  const [cargandoReales, setCargandoReales] =
    useState(true);

  const [errorReales, setErrorReales] =
    useState('');

  const [version, setVersion] =
    useState(0);

  // Actualizar los proyectos reales al abrir la pantalla.

  useFocusEffect(
    useCallback(() => {
      let activo = true;

      async function cargarProyectos() {
        setCargandoReales(true);
        setErrorReales('');
        setProyectosReales([]);

        try {
          if (!idAutenticador) {
            throw new Error(
              'Debes iniciar sesión.'
            );
          }

          const perfil =
            await perfilRepository.obtenerPorAutenticador(
              idAutenticador
            );

          if (!perfil) {
            throw new Error(
              'No se encontró tu perfil.'
            );
          }

          if (!activo) return;

          setProyectosReales(perfil.proyectos);

        } catch (error) {
          if (!activo) return;

          setErrorReales(
            error instanceof Error
              ? error.message
              : 'No fue posible cargar los proyectos.'
          );

        } finally {
          if (activo) {
            setCargandoReales(false);
          }
        }
      }

      void cargarProyectos();

      return () => {
        activo = false;
      };

    }, [
      idAutenticador,
      perfilRepository,
      version,
    ])
  );

  const proyectosRealesVisibles = useMemo(() => {
    const texto = query.trim().toLowerCase();

    return proyectosReales.filter(proyecto =>
      `${proyecto.nombre} ${proyecto.descripcion} ${proyecto.rol ?? ''}`
        .toLowerCase()
        .includes(texto)
    );
  }, [proyectosReales, query]);

  const visibleProjects = useMemo(
    () =>
      projects.filter(project =>
        membersFor(project.id).some(
          member => member.id === currentUser.id
        ) &&
        matchesProject(project, query)
      ),
    [
      projects,
      currentUser.id,
      query,
      membersFor,
    ]
  );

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

          {/* Buscador */}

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
              value={query}
              onChangeText={setQuery}
              placeholder="Buscar proyectos"
              placeholderTextColor={theme.textSecondary}
              style={[
                styles.search,
                { color: theme.text },
              ]}
              accessibilityLabel="Buscar en mis proyectos"
            />

            {!!query && (
              <Pressable
                onPress={() => setQuery('')}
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

          {/* Proyectos reales de Roble */}

          <Text
            style={[
              styles.sectionTitle,
              { color: theme.text },
            ]}
          >
            Mis proyectos registrados
          </Text>

          {cargandoReales ? (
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
          ) : errorReales ? (
            <ProjectPanel>
              <Text
                style={{
                  color: theme.danger,
                  lineHeight: 20,
                }}
              >
                {errorReales}
              </Text>

              <Pressable
                onPress={() =>
                  setVersion(valor => valor + 1)
                }
              >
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
          ) : proyectosRealesVisibles.length > 0 ? (
            proyectosRealesVisibles.map(proyecto => (
              <ProyectoRealCard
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
                {query
                  ? 'No encontramos proyectos con ese criterio.'
                  : 'No tienes proyectos registrados en Roble.'}
              </Text>
            </ProjectPanel>
          )}

          {/* Proyectos de demostración conservados */}

          <Text
            style={[
              styles.sectionTitle,
              { color: theme.text },
            ]}
          >
            Proyectos de demostración
          </Text>

          {visibleProjects.length ? (
            visibleProjects.map(project => (
              <MyProjectCard
                key={project.id}
                project={project}
                userId={currentUser.id}
                memberRole={
                  membersFor(project.id).find(
                    member => member.id === currentUser.id
                  )?.role ?? 'Integrante'
                }
                memberCount={
                  membersFor(project.id).length
                }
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
                No encontramos proyectos de demostración
                con ese criterio.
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

  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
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

  eventButton: {
    minHeight: 45,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
  },
});