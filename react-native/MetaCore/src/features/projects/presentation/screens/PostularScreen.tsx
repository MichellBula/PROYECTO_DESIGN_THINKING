import { useCallback, useState } from 'react';

import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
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

import { useDI } from '@/core/di/DIProvider';
import { TOKENS } from '@/core/di/tokens';

import { useAuth } from '@/features/auth/presentation/hooks/useAuth';

import type { ProjectInfo } from '@/features/buscar/domain/entities/ProjectInfo';
import type { RolPostulacion } from '../../domain/repositories/SolicitudRepository';
import type { RootStackParamList } from '@/navigation/types';

import { isProjectOpen } from '../../domain/services/ProjectRules';

import {
  PrimaryProjectButton,
  ProjectBackTitle,
  ProjectPanel,
} from '../components/ProjectUI';

import { useDemoProjects } from '../context/ProjectsContext';

import { BackgroundGradients } from '@/theme/theme';
import { useTheme, useThemeSettings } from '@/theme/useTheme';

type RoleOption = {
  id: string;
  name: string;
  quantity: number;
};

// Campo reutilizable para mostrar información personal.
function ReadOnlyField({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  const theme = useTheme();

  return (
    <View style={styles.field}>
      <Text style={[styles.fieldLabel, { color: theme.text }]}>
        {label}
      </Text>

      <View
        style={[
          styles.readonly,
          {
            backgroundColor: theme.card,
            borderColor: theme.border,
          },
        ]}
      >
        <Text
          style={{
            color: theme.textSecondary,
            fontSize: 14,
          }}
        >
          {value}
        </Text>
      </View>
    </View>
  );
}

// Comprobar si una convocatoria de Roble sigue abierta.
function isRemoteOpen(project: ProjectInfo): boolean {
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

export default function PostularScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const route =
    useRoute<RouteProp<RootStackParamList, 'Postular'>>();

  const { id } = route.params;

  const theme = useTheme();
  const { isDark } = useThemeSettings();

  const buscarRepository = useDI().resolve(TOKENS.BuscarRepository);
  const solicitudRepository = useDI().resolve(TOKENS.SolicitudRepository);

  const { idUsuario, perfilUsuario } = useAuth();

  // Mantener los proyectos de ejemplo.
  const {
    projects,
    currentUser,
    applications,
    submitApplication,
  } = useDemoProjects();

  const demoProject = projects.find(item => item.id === id);

  // Información obtenida desde Roble.
  const [remoteProject, setRemoteProject] = useState<ProjectInfo | null>(null);
  const [remoteRoles, setRemoteRoles] = useState<RolPostulacion[]>([]);
  const [alreadyApplied, setAlreadyApplied] = useState(false);

  const [isLoading, setIsLoading] = useState(!demoProject);
  const [isSending, setIsSending] = useState(false);

  const [selectedRole, setSelectedRole] = useState('');
  const [motivation, setMotivation] = useState('');
  const [rolesOpen, setRolesOpen] = useState(false);

  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  // Consultar el proyecto y sus roles al abrir la pantalla.
  useFocusEffect(
    useCallback(() => {
      if (demoProject) return;

      let active = true;

      const projectId = Number(id);

      if (!Number.isSafeInteger(projectId) || projectId <= 0) {
        setError('El identificador del proyecto no es válido.');
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setError('');

      async function loadData() {
        try {
          const [projectList, roles, solicitudes] = await Promise.all([
            buscarRepository.getProjects(),

            solicitudRepository.obtenerRolesDisponibles(projectId),

            idUsuario !== null
              ? solicitudRepository.obtenerSolicitudesEnviadas(idUsuario)
              : Promise.resolve([]),
          ]);

          if (!active) return;

          const project = projectList.find(
            item => item.idProyecto === projectId
          );

          setRemoteProject(project ?? null);
          setRemoteRoles(roles);

          setAlreadyApplied(
            solicitudes.some(item => item.idProyecto === projectId)
          );
        } catch (caught) {
          if (!active) return;

          setError(
            caught instanceof Error
              ? caught.message
              : 'No fue posible cargar los datos.'
          );
        } finally {
          if (active) {
            setIsLoading(false);
          }
        }
      }

      void loadData();

      return () => {
        active = false;
      };
    }, [
      id,
      demoProject,
      buscarRepository,
      solicitudRepository,
      idUsuario,
    ])
  );

  const project = demoProject ?? remoteProject;

  // Adaptar los roles al formato utilizado por el selector.
  const roleOptions: RoleOption[] = demoProject
    ? demoProject.roles.map(role => ({
        id: role.id,
        name: role.name,
        quantity: role.quantity,
      }))
    : remoteRoles.map(role => ({
        id: String(role.idProyectoRol),
        name: role.nombre,
        quantity: role.cantidad,
      }));

  const selected = roleOptions.find(
    role => role.id === selectedRole
  );

  const demoAlreadyApplied = demoProject
    ? applications.some(
        item =>
          item.projectId === demoProject.id &&
          item.applicantId === currentUser.id
      )
    : false;

  const isOwner = demoProject
    ? demoProject.leaderId === currentUser.id
    : false;

  const canApply = demoProject
    ? isProjectOpen(demoProject) &&
      !isOwner &&
      !demoAlreadyApplied
    : idUsuario !== null &&
      remoteProject !== null &&
      isRemoteOpen(remoteProject) &&
      remoteRoles.length > 0 &&
      !alreadyApplied;

  // Datos personales según el tipo de proyecto.
  const userName = demoProject
    ? currentUser.name
    : perfilUsuario?.nombreUsuario ?? 'No disponible';

  const userEmail = demoProject
    ? currentUser.email
    : perfilUsuario?.correoInstitucional ?? 'No disponible';

  const userCareer = demoProject
    ? currentUser.career
    : perfilUsuario?.carrera ?? 'No disponible';

  const userSemester = demoProject
    ? currentUser.semester
    : perfilUsuario?.semestre?.toString() ?? 'No disponible';

  // Enviar una postulación.
  async function send() {
    if (!project || isSending) return;

    setError('');

    if (!canApply) {
      setError('No puedes postularte a este proyecto.');
      return;
    }

    if (!selected) {
      setError('Selecciona un rol disponible.');
      return;
    }

    const comment = motivation.trim();

    if (!comment || comment.length > 500) {
      setError('El motivo debe tener entre 1 y 500 caracteres.');
      return;
    }

    // Conservar el comportamiento de los proyectos de ejemplo.
    if (demoProject) {
      const result = submitApplication(
        demoProject.id,
        selected.id,
        comment
      );

      if (!result.ok) {
        setError(result.message);
        return;
      }

      setSent(true);
      return;
    }

    if (idUsuario === null || remoteProject?.idProyecto == null) {
      setError('Debes iniciar sesión para enviar una solicitud.');
      return;
    }

    setIsSending(true);

    try {
      await solicitudRepository.crearSolicitud(idUsuario, {
        idProyecto: remoteProject.idProyecto,
        idProyectoRol: Number(selected.id),
        comentario: comment,
      });

      setAlreadyApplied(true);
      setSent(true);
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : 'No fue posible enviar la solicitud.'
      );
    } finally {
      setIsSending(false);
    }
  }

  // Mostrar carga o error si el proyecto aún no está disponible.
  if (!project) {
    return (
      <LinearGradient
        colors={BackgroundGradients[isDark ? 'dark' : 'light']}
        locations={[0, 0.24, 0.6, 1]}
        style={styles.root}
      >
        <View style={styles.statusContainer}>
          <ProjectBackTitle title="Completar solicitud" />

          {isLoading ? (
            <ActivityIndicator
              size="large"
              color={theme.primary}
            />
          ) : (
            <Text style={{ color: theme.textSecondary }}>
              {error || 'No encontramos el proyecto.'}
            </Text>
          )}
        </View>
      </LinearGradient>
    );
  }

  return (
    <LinearGradient
      colors={BackgroundGradients[isDark ? 'dark' : 'light']}
      locations={[0, 0.24, 0.6, 1]}
      style={styles.root}
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
      >
        <ProjectBackTitle title="Completar solicitud" />

        {sent ? (
          <ProjectPanel>
            <Text style={[styles.section, { color: theme.text }]}>
              Solicitud enviada
            </Text>

            <Text
              style={{
                color: theme.textSecondary,
                lineHeight: 21,
              }}
            >
              Tu solicitud para {project.name} quedó pendiente de respuesta.
              {demoProject
                ? ' Este es un registro de prueba.'
                : ' La solicitud fue registrada en Roble.'}
            </Text>

            <PrimaryProjectButton
              title="Ver mis solicitudes"
              onPress={() => navigation.replace('Solicitudes')}
            />

            <Pressable
              onPress={() =>
                navigation.replace('MainTabs', {
                  screen: 'Buscar',
                })
              }
              style={styles.textButton}
            >
              <Text style={{ color: theme.primary }}>
                Volver a buscar
              </Text>
            </Pressable>
          </ProjectPanel>
        ) : (
          <>
            {/* DATOS PERSONALES */}
            <Text style={[styles.section, { color: theme.text }]}>
              Datos personales
            </Text>

            <ReadOnlyField
              label={demoProject ? 'Nombre completo:' : 'Usuario:'}
              value={userName}
            />

            <ReadOnlyField
              label="Correo electrónico:"
              value={userEmail}
            />

            <View style={styles.twoColumns}>
              <View style={{ flex: 1 }}>
                <ReadOnlyField
                  label="Carrera:"
                  value={userCareer}
                />
              </View>

              <View style={{ flex: 1 }}>
                <ReadOnlyField
                  label="Semestre:"
                  value={userSemester}
                />
              </View>
            </View>

            {/* PARTICIPACIÓN */}
            <Text style={[styles.section, { color: theme.text }]}>
              Tu participación
            </Text>

            <View style={styles.field}>
              <Text
                style={[
                  styles.fieldLabel,
                  { color: theme.text },
                ]}
              >
                Rol deseado:
              </Text>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Seleccionar rol"
                disabled={!canApply || isSending}
                onPress={() => setRolesOpen(true)}
                style={[
                  styles.readonly,
                  {
                    backgroundColor: theme.card,
                    borderColor: theme.border,
                  },
                ]}
              >
                <Text
                  style={{
                    color: selected
                      ? theme.text
                      : theme.textSecondary,
                  }}
                >
                  {selected?.name ??
                    'Selecciona el rol al que deseas postularte'} ▾
                </Text>
              </Pressable>
            </View>

            {/* MOTIVACIÓN */}
            <View style={styles.field}>
              <Text
                style={[
                  styles.fieldLabel,
                  { color: theme.text },
                ]}
              >
                ¿Por qué deseas unirte al proyecto?
              </Text>

              <TextInput
                value={motivation}
                onChangeText={setMotivation}
                multiline
                maxLength={500}
                editable={canApply && !isSending}
                accessibilityLabel="Motivo de postulación"
                placeholder="Me quiero unir porque..."
                placeholderTextColor={theme.textSecondary}
                textAlignVertical="top"
                style={[
                  styles.motivationInput,
                  {
                    color: theme.text,
                    backgroundColor: theme.card,
                    borderColor: theme.border,
                  },
                ]}
              />

              <Text
                style={[
                  styles.counter,
                  { color: theme.textSecondary },
                ]}
              >
                {motivation.length}/500
              </Text>
            </View>

            {/* MENSAJES */}
            {!canApply && (
              <ProjectPanel>
                <Text style={{ color: theme.danger }}>
                  {demoAlreadyApplied || alreadyApplied
                    ? 'Ya tienes una solicitud para este proyecto.'
                    : isOwner
                      ? 'No puedes postularte a tu propio proyecto.'
                      : !demoProject && idUsuario === null
                        ? 'Debes iniciar sesión para postularte.'
                        : 'La convocatoria no tiene cupos disponibles o está cerrada.'}
                </Text>
              </ProjectPanel>
            )}

            {!!error && (
              <Text style={{ color: theme.danger }}>
                {error}
              </Text>
            )}

            {/* BOTONES */}
            <View style={styles.actions}>
              <Pressable
                onPress={() => navigation.goBack()}
                disabled={isSending}
                style={[
                  styles.cancel,
                  { borderColor: theme.border },
                ]}
              >
                <Text
                  style={{
                    color: theme.primary,
                    fontWeight: '600',
                  }}
                >
                  Cancelar
                </Text>
              </Pressable>

              <View style={{ flex: 1 }}>
                <PrimaryProjectButton
                  title={isSending ? 'Enviando...' : 'Enviar'}
                  onPress={() => void send()}
                  disabled={!canApply || isSending}
                />
              </View>
            </View>
          </>
        )}
      </ScrollView>

      {/* SELECTOR DE ROLES */}
      <Modal
        visible={rolesOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setRolesOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalPanel,
              { backgroundColor: theme.card },
            ]}
          >
            <Text style={[styles.section, { color: theme.text }]}>
              ¿Qué rol quieres desempeñar?
            </Text>

            <Text style={{ color: theme.textSecondary }}>
              Selecciona una opción para continuar
            </Text>

            {roleOptions
              .filter(role => role.quantity > 0)
              .map(role => (
                <Pressable
                  key={role.id}
                  style={styles.roleRow}
                  onPress={() => {
                    setSelectedRole(role.id);
                    setRolesOpen(false);
                  }}
                >
                  <Text style={{ color: theme.text }}>
                    {role.name} ({role.quantity} disponibles)
                  </Text>
                </Pressable>
              ))}

            <Pressable
              onPress={() => setRolesOpen(false)}
              style={styles.textButton}
            >
              <Text style={{ color: theme.primary }}>
                Cancelar
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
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
    paddingBottom: 28,
    gap: 18,
  },

  statusContainer: {
    padding: 24,
    gap: 20,
  },

  section: {
    fontSize: 17,
    fontWeight: '600',
    lineHeight: 24,
  },

  field: {
    gap: 8,
  },

  fieldLabel: {
    fontSize: 12,
    fontWeight: '600',
  },

  readonly: {
    minHeight: 52,
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 15,
    justifyContent: 'center',
    paddingVertical: 12,
  },

  twoColumns: {
    flexDirection: 'row',
    gap: 12,
  },

  motivationInput: {
    minHeight: 100,
    borderWidth: 1,
    borderRadius: 16,
    padding: 15,
    fontSize: 14,
  },

  counter: {
    fontSize: 11,
    textAlign: 'right',
  },

  actions: {
    flexDirection: 'row',
    gap: 12,
  },

  cancel: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 16,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(16,24,39,0.45)',
    justifyContent: 'flex-end',
  },

  modalPanel: {
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    padding: 24,
    gap: 14,
  },

  roleRow: {
    paddingVertical: 15,
  },

  textButton: {
    paddingVertical: 12,
    alignItems: 'center',
  },
});