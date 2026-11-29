import { useTheme } from '@/theme/useTheme';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';

import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { ProjectInfo } from '../../data/information_list';
import { DemoProject } from '@/features/projects/domain/entities/DemoProject';
import { isProjectOpen } from '@/features/projects/domain/services/ProjectRules';
import { ProjectIcon, ProjectPanel, ProjectTag} from '@/features/projects/presentation/components/ProjectUI';
import { formatClosingDate } from '@/features/projects/domain/utils/ProjectDateUtils';





type CardProject = DemoProject | ProjectInfo;

type Props = {
  project: CardProject;
  onOpen: () => void;
};

// Identifica si el proyecto proviene de los datos de ejemplo.
function isDemo(project: CardProject): project is DemoProject {
  return 'icon' in project;
}

// Comprueba si la convocatoria sigue disponible.
function isAvailable(project: CardProject): boolean {
  if (isDemo(project)) {
    return isProjectOpen(project);
  }

  const [day, month, year] = project.closingDate
    .split('/')
    .map(Number);

  if (!day || !month || !year) {
    return false;
  }

  const closing = new Date(year, month - 1, day, 23, 59, 59);

  return (
    closing.getFullYear() === year &&
    closing.getMonth() === month - 1 &&
    closing.getDate() === day &&
    closing.getTime() >= Date.now() &&
    Number(project.vacancies) > 0
  );
}

// Adapta el formato de fecha según el origen del proyecto.
function getClosingDate(project: CardProject): string {
  if (isDemo(project)) {
    return formatClosingDate(project.closingDate);
  }

  return project.closingDate || 'No definida';
}

export function ProjectCard({ project, onOpen }: Props) {
  const theme = useTheme();

  const [menuOpen, setMenuOpen] = useState(false);

  const open = isAvailable(project);

  return (
    <ProjectPanel>
      <View style={styles.header}>

        {/* INFORMACIÓN PRINCIPAL */}
        <Pressable
          onPress={onOpen}
          accessibilityRole="button"
          accessibilityLabel={`Ver detalles de ${project.name}`}
          style={styles.identity}
        >

          {/* ICONO DEL PROYECTO */}
          {isDemo(project) ? (
            <ProjectIcon project={project} />
          ) : (
            <View
              style={[
                styles.icon,
                { backgroundColor: theme.badgeBackground },
              ]}
            >
              <SymbolView
                name={{
                  ios: 'folder.fill',
                  android: 'folder',
                  web: 'folder',
                }}
                size={28}
                tintColor={theme.primary}
              />
            </View>
          )}

          <View style={styles.info}>
            <Text
              style={[styles.name, { color: theme.text }]}
              numberOfLines={2}
            >
              Nombre: {project.name}
            </Text>

            <Text
              style={[
                styles.leader,
                { color: theme.textSecondary },
              ]}
              numberOfLines={1}
            >
              Líder: {project.leader}
            </Text>
          </View>
        </Pressable>

        {/* MENÚ DE OPCIONES */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Opciones de ${project.name}`}
          onPress={() => setMenuOpen(value => !value)}
          style={styles.more}
        >
          <Text
            style={{
              color: theme.textSecondary,
              fontSize: 22,
              fontWeight: '700',
            }}
          >
            ···
          </Text>
        </Pressable>
      </View>

      {menuOpen && (
        <Pressable
          onPress={() => {
            setMenuOpen(false);
            onOpen();
          }}
          style={[
            styles.menu,
            { backgroundColor: theme.backgroundSelected },
          ]}
        >
          <Text style={{ color: theme.text }}>
            Ver detalles del proyecto
          </Text>
        </Pressable>
      )}

      {/* INTEGRANTES Y VACANTES */}
      <Pressable
        onPress={onOpen}
        accessibilityRole="button"
        style={styles.tags}
      >
        <View style={{ flex: 1 }}>
          <ProjectTag
            label={`Integrantes: ${project.members}`}
          />
        </View>

        <View style={{ flex: 1 }}>
          <ProjectTag
            label={`Vacantes: ${project.vacancies}`}
          />
        </View>
      </Pressable>

      {/* FECHA DE CIERRE */}
      <View style={styles.footer}>
        <Text
          style={{
            color: theme.textSecondary,
            fontSize: 11,
          }}
        >
          Fecha cierre: {getClosingDate(project)}
        </Text>

        {!open && (
          <Text
            style={{
              color: theme.primary,
              fontSize: 11,
              fontWeight: '700',
            }}
          >
            Inspiración
          </Text>
        )}
      </View>
    </ProjectPanel>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },

  identity: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },

  icon: {
    width: 52,
    height: 52,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },

  info: {
    flex: 1,
    gap: 5,
  },

  name: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '600',
  },

  leader: {
    fontSize: 11,
  },

  more: {
    width: 30,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },

  tags: {
    flexDirection: 'row',
    gap: 10,
  },

  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  menu: {
    padding: 12,
    borderRadius: 12,
  },
});