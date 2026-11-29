import { useDI } from '@/core/di/DIProvider';
import { TOKENS } from '@/core/di/tokens';

import { ProjectCard } from '@/features/projects/presentation/components/ProjectCard';
import { ProjectPanel } from '@/features/projects/presentation/components/ProjectUI';
import { useBuscarViewModel } from '../viewmodels/useBuscarViewModel';

import type { ProjectInfo } from '../../domain/entities/ProjectInfo';
import type { RootStackParamList } from '@/navigation/types';

import { BackgroundGradients } from '@/theme/theme';
import { useTheme, useThemeSettings } from '@/theme/useTheme';

import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { LinearGradient } from 'expo-linear-gradient';
import { SymbolView } from 'expo-symbols';

import { useMemo } from 'react';

import {
  ActivityIndicator,
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

// Permite buscar sin distinguir mayúsculas ni tildes.
function matchesSearch(project: ProjectInfo, query: string): boolean {
  const normalize = (text: string) =>
    text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

  const content = [
    project.name,
    project.leader,
    project.area,
    project.description,
    project.keywords,
    ...project.requirements,
    ...project.roles,
  ].join(' ');

  return normalize(content).includes(normalize(query.trim()));
}

export default function BuscarScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const theme = useTheme();
  const { isDark } = useThemeSettings();

  // Obtener el repositorio de Buscar desde el contenedor DI.
  const repository = useDI().resolve(TOKENS.BuscarRepository);

  const {
    searchText,
    setSearchText,
    showAvailable,
    filters,
    isLoading,
    errorMessage,
    visibleProjects,
    changeView,
    addFilter,
    removeFilter,
    clearFilters,
    refreshProjects,
  } = useBuscarViewModel(repository);

  // Mostrar resultados mientras se escribe.
  const displayedProjects = useMemo(
    () =>
      visibleProjects.filter(project =>
        matchesSearch(project, searchText)
      ),
    [visibleProjects, searchText]
  );

  // Cambiar entre Disponibles e Inspiración.
  function selectTab(available: boolean) {
    changeView(available);
    clearFilters();
  }

  // Abrir los detalles del proyecto seleccionado.
  function openProject(project: ProjectInfo) {
    if (project.idProyecto == null) {
      Alert.alert(
        'Proyecto no disponible',
        'Este proyecto no tiene un identificador válido.'
      );
      return;
    }

    navigation.push('ProyectoDetalle', {
      id: String(project.idProyecto),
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
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={() => void refreshProjects()}
            tintColor={theme.primary}
          />
        }
      >

        {/* TÍTULO */}
        <Text style={[styles.title, { color: theme.text }]}>
          ¡Encuentra proyectos disponibles!
        </Text>

        {/* PESTAÑAS */}
        <View
          style={[
            styles.tabs,
            { backgroundColor: theme.backgroundSelected },
          ]}
        >
          {[
            { label: 'Disponibles', value: true },
            { label: 'Inspiración', value: false },
          ].map(item => (
            <Pressable
              key={item.label}
              accessibilityRole="button"
              accessibilityState={{
                selected: showAvailable === item.value,
              }}
              onPress={() => selectTab(item.value)}
              style={[
                styles.tab,
                showAvailable === item.value && {
                  backgroundColor: theme.primary,
                },
              ]}
            >
              <Text
                style={{
                  color:
                    showAvailable === item.value
                      ? theme.onPrimary
                      : theme.textSecondary,
                  fontWeight: '600',
                  fontSize: 12,
                }}
              >
                {item.label}
              </Text>
            </Pressable>
          ))}
        </View>

        {/* BARRA DE BÚSQUEDA */}
        <ProjectPanel style={{ padding: 16 }}>
          <View
            style={[
              styles.searchBar,
              { backgroundColor: theme.badgeBackground },
            ]}
          >
            <TextInput
              value={searchText}
              onChangeText={setSearchText}
              onSubmitEditing={addFilter}
              placeholder="Buscar por categoría, rol o nombre"
              placeholderTextColor={theme.textSecondary}
              accessibilityLabel="Buscar proyectos"
              returnKeyType="search"
              style={[
                styles.searchInput,
                { color: theme.text },
              ]}
            />

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Agregar filtro"
              onPress={addFilter}
              style={styles.searchButton}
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
            </Pressable>
          </View>
        </ProjectPanel>

        {/* FILTROS SELECCIONADOS */}
        {filters.length > 0 && (
          <View style={styles.filters}>
            {filters.map(filter => (
              <Pressable
                key={filter}
                accessibilityRole="button"
                accessibilityLabel={`Quitar filtro ${filter}`}
                onPress={() => removeFilter(filter)}
                style={[
                  styles.chip,
                  { backgroundColor: theme.badgeBackground },
                ]}
              >
                <Text
                  style={{
                    color: theme.primary,
                    fontSize: 11,
                  }}
                >
                  {filter} ×
                </Text>
              </Pressable>
            ))}

            <Pressable
              onPress={clearFilters}
              style={styles.chip}
            >
              <Text
                style={{
                  color: theme.primary,
                  fontSize: 11,
                }}
              >
                Limpiar
              </Text>
            </Pressable>
          </View>
        )}

        {/* ENCABEZADO DE RESULTADOS */}
        <View style={styles.headingRow}>
          <Text
            style={[
              styles.heading,
              { color: theme.text },
            ]}
          >
            {showAvailable
              ? 'Grupos disponibles:'
              : 'Proyectos anteriores:'}
          </Text>

          <Text
            style={[
              styles.counter,
              { color: theme.primary },
            ]}
          >
            {displayedProjects.length}
          </Text>
        </View>

        {/* ESTADO DE CARGA */}
        {isLoading && displayedProjects.length === 0 && (
          <ActivityIndicator
            size="large"
            color={theme.primary}
          />
        )}

        {/* ERROR AL CONSULTAR ROBLE */}
        {!isLoading && errorMessage !== '' && (
          <ProjectPanel>
            <Text style={{ color: theme.text }}>
              {errorMessage}
            </Text>

            <Pressable
              onPress={() => void refreshProjects()}
            >
              <Text
                style={{
                  color: theme.primary,
                  fontWeight: '600',
                }}
              >
                Reintentar
              </Text>
            </Pressable>
          </ProjectPanel>
        )}

        {/* LISTA DE PROYECTOS */}
        {!isLoading &&
          errorMessage === '' &&
          displayedProjects.map(project => (
            <ProjectCard
              key={project.idProyecto ?? project.name}
              project={project}
              onOpen={() => openProject(project)}
            />
          ))}

        {/* SIN RESULTADOS */}
        {!isLoading &&
          errorMessage === '' &&
          displayedProjects.length === 0 && (
            <ProjectPanel>
              <Text
                style={{
                  color: theme.text,
                  fontWeight: '600',
                }}
              >
                Sin resultados
              </Text>

              <Text style={{ color: theme.textSecondary }}>
                {showAvailable
                  ? 'No encontramos convocatorias con esos filtros.'
                  : 'Todavía no hay proyectos anteriores con esos filtros.'}
              </Text>
            </ProjectPanel>
          )}
      </ScrollView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },

  content: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    paddingHorizontal: 24,
    paddingTop: 18,
    paddingBottom: 30,
    gap: 18,
  },

  title: {
    fontSize: 24,
    lineHeight: 34,
    fontWeight: '700',
  },

  tabs: {
    flexDirection: 'row',
    borderRadius: 20,
    padding: 4,
    gap: 4,
  },

  tab: {
    flex: 1,
    minHeight: 40,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 16,
  },

  searchBar: {
    flexDirection: 'row',
    minHeight: 46,
    borderRadius: 28,
    alignItems: 'center',
  },

  searchInput: {
    flex: 1,
    minWidth: 0,
    paddingLeft: 16,
    paddingVertical: 12,
    fontSize: 13,
  },

  searchButton: {
    width: 46,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
  },

  filters: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },

  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
  },

  headingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  heading: {
    fontSize: 16,
    fontWeight: '600',
  },

  counter: {
    fontSize: 16,
    fontWeight: '700',
  },
});