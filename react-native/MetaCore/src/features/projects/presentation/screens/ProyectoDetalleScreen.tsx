import { useCallback, useState } from 'react';

import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  useFocusEffect,
  useNavigation,
  useRoute,
} from '@react-navigation/native';

import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { LinearGradient } from 'expo-linear-gradient';
import { SymbolView } from 'expo-symbols';

import { useDI } from '@/core/di/DIProvider';
import { TOKENS } from '@/core/di/tokens';

import type { ProjectInfo } from '@/features/buscar/domain/entities/ProjectInfo';
import type { RootStackParamList } from '@/navigation/types';

import { BackgroundGradients } from '@/theme/theme';
import { useTheme, useThemeSettings } from '@/theme/useTheme';

import { isProjectOpen } from '../../domain/services/ProjectRules';
import { formatClosingDate } from '../../domain/utils/ProjectDateUtils';

import {
  PrimaryProjectButton,
  ProjectBackTitle,
  ProjectIcon,
  ProjectPanel,
  ProjectTag,
} from '../components/ProjectUI';

import { useDemoProjects } from '../context/ProjectsContext';

// Verificar disponibilidad de un proyecto de Roble.
function isRemoteAvailable(project: ProjectInfo): boolean {
  const [day, month, year] = project.closingDate
    .split('/')
    .map(Number);

  if (!day || !month || !year) return false;

  const closing = new Date(year, month - 1, day, 23, 59, 59);

  return (
    closing.getFullYear() === year &&
    closing.getMonth() === month - 1 &&
    closing.getDate() === day &&
    closing.getTime() >= Date.now() &&
    Number(project.vacancies) > 0
  );
}

export default function ProyectoDetalleScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const route =
    useRoute<RouteProp<RootStackParamList, 'ProyectoDetalle'>>();

  const { id } = route.params;

  const theme = useTheme();
  const { isDark } = useThemeSettings();

  const repository = useDI().resolve(TOKENS.BuscarRepository);

  const {
    projects,
    currentUser,
    applications,
  } = useDemoProjects();

  const demoProject = projects.find(item => item.id === id);

  const [remoteProject, setRemoteProject] = useState<ProjectInfo | null>(null);
  const [isLoading, setIsLoading] = useState(!demoProject);
  const [errorMessage, setErrorMessage] = useState('');

  // Consultar los datos cuando el proyecto proviene de Roble.
  useFocusEffect(
    useCallback(() => {
      if (demoProject) return;

      let active = true;

      setIsLoading(true);
      setErrorMessage('');

      void repository
        .getProjects()
        .then(result => {
          if (!active) return;

          const found = result.find(
            project => String(project.idProyecto) === id
          );

          setRemoteProject(found ?? null);
        })
        .catch(error => {
          if (!active) return;

          setErrorMessage(
            error instanceof Error
              ? error.message
              : 'No fue posible consultar el proyecto.'
          );
        })
        .finally(() => {
          if (active) {
            setIsLoading(false);
          }
        });

      return () => {
        active = false;
      };
    }, [repository, id, demoProject])
  );

  const project = demoProject ?? remoteProject;

  // Mostrar carga, error o proyecto inexistente.
  if (!project) {
    return (
      <LinearGradient
        colors={BackgroundGradients[isDark ? 'dark' : 'light']}
        locations={[0, 0.24, 0.6, 1]}
        style={styles.root}
      >
        <View style={styles.statusContainer}>
          <ProjectBackTitle title="Detalle del proyecto" />

          {isLoading ? (
            <ActivityIndicator
              size="large"
              color={theme.primary}
            />
          ) : (
            <Text style={{ color: theme.textSecondary }}>
              {errorMessage || 'No encontramos este proyecto.'}
            </Text>
          )}
        </View>
      </LinearGradient>
    );
  }

  const open = demoProject
    ? isProjectOpen(demoProject)
    : isRemoteAvailable(remoteProject!);

  const own = demoProject
    ? demoProject.leaderId === currentUser.id
    : false;

  const existing = demoProject
    ? applications.find(
        item =>
          item.projectId === demoProject.id &&
          item.applicantId === currentUser.id
      )
    : undefined;

  const canApply = open && !own && !existing;

  const buttonText = !open
    ? 'Convocatoria cerrada'
    : own
      ? 'Eres líder de este proyecto'
      : existing
        ? `Solicitud ${existing.status}`
        : 'Postularse';

  const category = demoProject
    ? demoProject.category
    : remoteProject?.area ?? 'Sin categoría';

  const closingDate = demoProject
    ? formatClosingDate(demoProject.closingDate)
    : remoteProject?.closingDate || 'No definida';

  const roles = demoProject
    ? demoProject.roles.map(
        role => `${role.name} (${role.quantity})`
      )
    : remoteProject?.roles ?? [];

  // Navegar a Postular con el ID correcto del proyecto.
  function handleApply() {
    const projectId = demoProject?.id ??
      (
        remoteProject?.idProyecto != null
          ? String(remoteProject.idProyecto)
          : null
      );

    if (!projectId) return;

    navigation.push('Postular', {
      id: projectId,
    });
  }

  return (
    <LinearGradient
      colors={BackgroundGradients[isDark ? 'dark' : 'light']}
      locations={[0, 0.24, 0.6, 1]}
      style={styles.root}
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <ProjectBackTitle
          title={
            open
              ? 'Proyecto disponible'
              : 'Proyecto de inspiración'
          }
        />

        {/* INFORMACIÓN PRINCIPAL */}
        <ProjectPanel style={{ padding: 22 }}>
          <View style={styles.identity}>
            {demoProject ? (
              <ProjectIcon project={demoProject} size={72} />
            ) : (
              <View
                style={[
                  styles.defaultIcon,
                  { backgroundColor: theme.badgeBackground },
                ]}
              >
                <SymbolView
                  name={{
                    ios: 'folder.fill',
                    android: 'folder',
                    web: 'folder',
                  }}
                  size={38}
                  tintColor={theme.primary}
                />
              </View>
            )}

            <View style={styles.projectInfo}>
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
                  fontSize: 12,
                }}
              >
                {category}
              </Text>
            </View>
          </View>

          <Text
            style={{
              color: theme.textSecondary,
              fontSize: 12,
            }}
          >
            Líder: {project.leader}
          </Text>

          <View style={styles.tags}>
            <ProjectTag
              label={`${project.members} integrantes`}
            />

            <ProjectTag
              label={`${project.vacancies} vacantes`}
              accent
            />
          </View>
        </ProjectPanel>

        {/* ROLES */}
        <Text
          style={[
            styles.section,
            { color: theme.text },
          ]}
        >
          Roles disponibles:
        </Text>

        <View style={styles.tags}>
          {roles.length > 0 ? (
            roles.map((role, index) => (
              <ProjectTag
                key={`${role}-${index}`}
                label={role}
              />
            ))
          ) : (
            <Text style={{ color: theme.textSecondary }}>
              No se especificaron roles.
            </Text>
          )}
        </View>

        {/* DESCRIPCIÓN */}
        <ProjectPanel>
          <Text
            style={[
              styles.section,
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
            {project.description || 'Sin descripción.'}
          </Text>
        </ProjectPanel>

        {/* REQUISITOS */}
        <ProjectPanel>
          <Text
            style={[
              styles.section,
              { color: theme.text },
            ]}
          >
            Requisitos:
          </Text>

          {project.requirements.length > 0 ? (
            project.requirements.map((requirement, index) => (
              <Text
                key={`${requirement}-${index}`}
                style={[
                  styles.body,
                  { color: theme.textSecondary },
                ]}
              >
                • {requirement}
              </Text>
            ))
          ) : (
            <Text
              style={[
                styles.body,
                { color: theme.textSecondary },
              ]}
            >
              No se especificaron requisitos.
            </Text>
          )}
        </ProjectPanel>

        {/* HABILIDADES Y FECHA */}
        <ProjectPanel>
          <Text
            style={[
              styles.section,
              { color: theme.text },
            ]}
          >
            Habilidades relacionadas:
          </Text>

          {demoProject ? (
            <View style={styles.tags}>
              {demoProject.skills.map(skill => (
                <ProjectTag
                  key={skill}
                  label={skill}
                />
              ))}
            </View>
          ) : (
            <Text
              style={[
                styles.body,
                { color: theme.textSecondary },
              ]}
            >
              {remoteProject?.keywords || 'No especificadas.'}
            </Text>
          )}

          <Text
            style={{
              color: theme.textSecondary,
              fontSize: 12,
            }}
          >
            Cierre de convocatoria: {closingDate}
          </Text>
        </ProjectPanel>
      </ScrollView>

      {/* BOTÓN POSTULARSE */}
      <View
        style={[
          styles.footer,
          {
            backgroundColor: theme.background,
            borderColor: theme.border,
          },
        ]}
      >
        <PrimaryProjectButton
          title={buttonText}
          disabled={!canApply}
          onPress={handleApply}
        />
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },

  content: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: 640,
    paddingHorizontal: 24,
    paddingTop: 18,
    paddingBottom: 30,
    gap: 18,
  },

  statusContainer: {
    padding: 24,
    gap: 20,
  },

  identity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },

  defaultIcon: {
    width: 72,
    height: 72,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },

  projectInfo: {
    flex: 1,
    gap: 6,
  },

  projectName: {
    fontSize: 23,
    lineHeight: 31,
    fontWeight: '700',
  },

  section: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '600',
  },

  body: {
    fontSize: 14,
    lineHeight: 20,
  },

  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },

  footer: {
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderTopWidth: 1,
  },
});