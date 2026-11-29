import { LinearGradient } from 'expo-linear-gradient';
import { SymbolView } from 'expo-symbols';

import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { AppScrollView } from '@/core/components/ui/app-scroll-view';

import { BackgroundGradients } from '@/theme/theme';

import {
  useTheme,
  useThemeSettings,
} from '@/theme/useTheme';

import {
  usePerfilViewModel,
} from '../viewmodels/usePerfilViewModel';

export default function PerfilScreen() {

  const theme = useTheme();
  const { isDark } = useThemeSettings();

  const {
    perfil,
    cargando,
    error,
    refrescar,
    salir,
  } = usePerfilViewModel();

  // ======================================================
  // ESTADO DE CARGA
  // ======================================================

  if (cargando && !perfil) {
    return (
      <View
        style={[
          styles.center,
          { backgroundColor: theme.background },
        ]}
      >
        <ActivityIndicator
          size="large"
          color={theme.primary}
        />

        <Text style={{ color: theme.textSecondary }}>
          Cargando perfil...
        </Text>
      </View>
    );
  }

  // ======================================================
  // USUARIO SIN PERFIL REGISTRADO
  // ======================================================

  if (!perfil) {
    return (
      <View
        style={[
          styles.center,
          { backgroundColor: theme.background },
        ]}
      >
        <SymbolView
          name={{
            ios: 'person.crop.circle',
            android: 'account_circle',
            web: 'account_circle',
          }}
          size={70}
          tintColor={theme.primary}
        />

        <Text
          style={[
            styles.sectionTitle,
            { color: theme.text },
          ]}
        >
          Perfil no disponible
        </Text>

        <Text
          style={[
            styles.emptyText,
            { color: theme.textSecondary },
          ]}
        >
          {error ||
            'No se encontró información de tu perfil en Roble.'}
        </Text>

        <Pressable
          onPress={refrescar}
          disabled={cargando}
          style={[
            styles.actionButton,
            { backgroundColor: theme.primary },
          ]}
        >
          <Text style={{ color: theme.onPrimary }}>
            Volver a intentar
          </Text>
        </Pressable>

        <Pressable onPress={salir}>
          <Text style={{ color: theme.danger }}>
            Cerrar sesión
          </Text>
        </Pressable>
      </View>
    );
  }

  // ======================================================
  // ESTADÍSTICAS DEL USUARIO
  // ======================================================

  const estadisticas = [
    {
      titulo: 'Reputación',
      valor:
        perfil.calificacionUsuario === null
          ? '— / 5'
          : `${perfil.calificacionUsuario.toFixed(1)} / 5`,
    },
    {
      titulo: 'Proyectos',
      valor: String(perfil.numeroProyectos),
    },
    {
      titulo: 'Me gusta',
      valor: String(perfil.numeroLikes),
    },
  ];

  // ======================================================
  // PANTALLA PRINCIPAL
  // ======================================================

  return (
    <LinearGradient
      colors={
        BackgroundGradients[
          isDark ? 'dark' : 'light'
        ]
      }
      locations={[0, 0.24, 0.6, 1]}
      style={styles.root}
    >
      <AppScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={cargando}
            onRefresh={refrescar}
            tintColor={theme.primary}
            colors={[theme.primary]}
          />
        }
      >
        <View style={styles.content}>

          {/* TÍTULO */}

          <Text
            style={[
              styles.title,
              { color: theme.text },
            ]}
          >
            Perfil
          </Text>

          {/* INFORMACIÓN PERSONAL */}

          <View
            style={[
              styles.profileCard,
              {
                backgroundColor: theme.card,
                borderColor: theme.border,
              },
            ]}
          >
            <View
              style={[
                styles.avatar,
                {
                  backgroundColor: theme.cardTint,
                },
              ]}
            >
              <SymbolView
                name={{
                  ios: 'person.fill',
                  android: 'person',
                  web: 'person',
                }}
                size={56}
                tintColor={theme.primary}
              />
            </View>

            <View style={styles.personalInfo}>

              <Text
                style={[
                  styles.username,
                  { color: theme.text },
                ]}
              >
                @{perfil.nombreUsuario.replace(/^@/, '')}
              </Text>

              <Text
                style={[
                  styles.career,
                  { color: theme.textSecondary },
                ]}
              >
                {perfil.carrera ||
                  'Carrera no registrada'}
              </Text>

              <Text
                style={[
                  styles.academicInfo,
                  { color: theme.text },
                ]}
              >
                Universidad del Norte
              </Text>

              <Text
                style={[
                  styles.academicInfo,
                  { color: theme.textSecondary },
                ]}
              >
                {perfil.semestre !== null
                  ? `Semestre ${perfil.semestre}`
                  : 'Semestre no registrado'}
              </Text>

            </View>
          </View>

          {/* ESTADÍSTICAS */}

          <View style={styles.statsRow}>

            {estadisticas.map(estadistica => (
              <View
                key={estadistica.titulo}
                style={[
                  styles.statCard,
                  {
                    backgroundColor: theme.card,
                    borderColor: theme.border,
                  },
                ]}
              >
                <Text
                  adjustsFontSizeToFit
                  numberOfLines={1}
                  style={[
                    styles.statValue,
                    { color: theme.primary },
                  ]}
                >
                  {estadistica.valor}
                </Text>

                <Text
                  style={[
                    styles.statLabel,
                    { color: theme.textSecondary },
                  ]}
                >
                  {estadistica.titulo}
                </Text>
              </View>
            ))}

          </View>

          {/* SOBRE MÍ */}

          <View style={styles.section}>
            <Text
              style={[
                styles.sectionTitle,
                { color: theme.text },
              ]}
            >
              Sobre mí
            </Text>

            <Text
              style={[
                styles.description,
                { color: theme.textSecondary },
              ]}
            >
              Este usuario aún no ha agregado una descripción.
            </Text>
          </View>

          {/* HABILIDADES */}

          <View style={styles.section}>

            <Text
              style={[
                styles.sectionTitle,
                { color: theme.text },
              ]}
            >
              Habilidades:
            </Text>

            {perfil.habilidades.length > 0 ? (

              <View style={styles.skillsContainer}>

                {perfil.habilidades.map(habilidad => (
                  <View
                    key={habilidad}
                    style={[
                      styles.skillChip,
                      {
                        backgroundColor:
                          theme.badgeBackground,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.skillText,
                        { color: theme.badgeText },
                      ]}
                    >
                      {habilidad}
                    </Text>
                  </View>
                ))}

              </View>

            ) : (

              <Text
                style={[
                  styles.description,
                  { color: theme.textSecondary },
                ]}
              >
                Aún no hay habilidades registradas.
              </Text>

            )}

          </View>

          {/* PROYECTOS */}

          <View style={styles.section}>

            <Text
              style={[
                styles.sectionTitle,
                { color: theme.text },
              ]}
            >
              Proyectos en los que he participado:
            </Text>

            {perfil.proyectos.length > 0 ? (

              <View style={styles.projectsContainer}>

                {perfil.proyectos.map(proyecto => (
                  <View
                    key={proyecto.idProyecto}
                    style={[
                      styles.projectCard,
                      {
                        backgroundColor: theme.card,
                        borderColor: theme.border,
                      },
                    ]}
                  >

                    {/* IMAGEN PREDETERMINADA */}

                    <View
                      style={[
                        styles.projectImage,
                        {
                          backgroundColor: theme.cardTint,
                        },
                      ]}
                    >
                      <SymbolView
                        name={{
                          ios: 'folder.fill',
                          android: 'folder',
                          web: 'folder',
                        }}
                        size={34}
                        tintColor={theme.primary}
                      />
                    </View>

                    {/* INFORMACIÓN DEL PROYECTO */}

                    <View style={styles.projectInfo}>

                      <Text
                        style={[
                          styles.projectName,
                          { color: theme.text },
                        ]}
                      >
                        {proyecto.nombre}
                      </Text>

                      <Text
                        numberOfLines={3}
                        style={[
                          styles.projectDescription,
                          { color: theme.textSecondary },
                        ]}
                      >
                        {proyecto.descripcion ||
                          'Sin descripción'}
                      </Text>

                      <Text
                        style={[
                          styles.projectRole,
                          { color: theme.primary },
                        ]}
                      >
                        Rol: {proyecto.rol ||
                          'No especificado'}
                      </Text>

                    </View>
                  </View>
                ))}

              </View>

            ) : (

              <View
                style={[
                  styles.emptyCard,
                  {
                    backgroundColor: theme.card,
                    borderColor: theme.border,
                  },
                ]}
              >
                <SymbolView
                  name={{
                    ios: 'folder',
                    android: 'folder_open',
                    web: 'folder_open',
                  }}
                  size={35}
                  tintColor={theme.textSecondary}
                />

                <Text
                  style={[
                    styles.emptyText,
                    { color: theme.textSecondary },
                  ]}
                >
                  Aún no has participado en proyectos.
                </Text>
              </View>

            )}

          </View>

          {/* MENSAJE DE ERROR */}

          {!!error && (
            <Text
              style={[
                styles.errorText,
                { color: theme.danger },
              ]}
            >
              {error}
            </Text>
          )}

          {/* ACTUALIZAR PERFIL */}

          <Pressable
            onPress={refrescar}
            disabled={cargando}
            style={[
              styles.refreshButton,
              {
                borderColor: theme.border,
                backgroundColor: theme.card,
                opacity: cargando ? 0.6 : 1,
              },
            ]}
          >
            <SymbolView
              name={{
                ios: 'arrow.clockwise',
                android: 'refresh',
                web: 'refresh',
              }}
              size={20}
              tintColor={theme.primary}
            />

            <Text
              style={[
                styles.buttonText,
                { color: theme.primary },
              ]}
            >
              Actualizar perfil
            </Text>
          </Pressable>

          {/* CERRAR SESIÓN */}

          <Pressable
            onPress={salir}
            disabled={cargando}
            style={[
              styles.logoutButton,
              {
                borderColor: theme.danger,
                opacity: cargando ? 0.6 : 1,
              },
            ]}
          >
            <SymbolView
              name={{
                ios: 'rectangle.portrait.and.arrow.right',
                android: 'logout',
                web: 'logout',
              }}
              size={20}
              tintColor={theme.danger}
            />

            <Text
              style={[
                styles.buttonText,
                { color: theme.danger },
              ]}
            >
              Cerrar sesión
            </Text>
          </Pressable>

        </View>
      </AppScrollView>
    </LinearGradient>
  );
}

// ======================================================
// ESTILOS
// ======================================================

const styles = StyleSheet.create({

  root: {
    flex: 1,
  },

  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 28,
    gap: 18,
  },

  scrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 30,
  },

  content: {
    width: '100%',
    maxWidth: 650,
    gap: 20,
  },

  title: {
    fontSize: 28,
    fontWeight: '700',
  },

  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 22,
    borderWidth: 1,
    padding: 18,
    gap: 16,
  },

  avatar: {
    width: 100,
    height: 110,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },

  personalInfo: {
    flex: 1,
    gap: 5,
  },

  username: {
    fontSize: 19,
    fontWeight: '700',
  },

  career: {
    fontSize: 13,
    lineHeight: 19,
  },

  academicInfo: {
    fontSize: 13,
    lineHeight: 19,
  },

  statsRow: {
    flexDirection: 'row',
    gap: 10,
  },

  statCard: {
    flex: 1,
    minWidth: 0,
    minHeight: 90,
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: 8,
    paddingVertical: 15,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },

  statValue: {
    fontSize: 24,
    fontWeight: '700',
  },

  statLabel: {
    fontSize: 12,
    fontWeight: '500',
    textAlign: 'center',
  },

  section: {
    gap: 12,
  },

  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
  },

  description: {
    fontSize: 14,
    lineHeight: 22,
  },

  skillsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },

  skillChip: {
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
  },

  skillText: {
    fontSize: 12,
    fontWeight: '600',
  },

  projectsContainer: {
    gap: 12,
  },

  projectCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 20,
    borderWidth: 1,
    padding: 14,
    gap: 14,
  },

  projectImage: {
    width: 80,
    height: 85,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },

  projectInfo: {
    flex: 1,
    gap: 6,
  },

  projectName: {
    fontSize: 15,
    fontWeight: '700',
  },

  projectDescription: {
    fontSize: 12,
    lineHeight: 18,
  },

  projectRole: {
    fontSize: 12,
    fontWeight: '600',
  },

  emptyCard: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 24,
    alignItems: 'center',
    gap: 12,
  },

  emptyText: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 20,
  },

  errorText: {
    fontSize: 13,
    lineHeight: 20,
  },

  actionButton: {
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 15,
  },

  refreshButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: 16,
    padding: 15,
    gap: 10,
  },

  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: 16,
    padding: 15,
    gap: 10,
  },

  buttonText: {
    fontSize: 14,
    fontWeight: '600',
  },

});