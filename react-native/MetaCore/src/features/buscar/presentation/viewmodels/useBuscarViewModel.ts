import { useFocusEffect } from '@react-navigation/native';

import {
  useCallback,
  useMemo,
  useRef,
  useState,
} from 'react';

import type { ProjectInfo } from '../../domain/entities/ProjectInfo';
import type { BuscarRepository } from '../../domain/repositories/BuscarRepository';

// Normaliza textos para comparar sin distinguir tildes o mayúsculas.
function normalizeText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

// Determina si un proyecto tiene convocatoria vigente y vacantes.
function checkAvailability(project: ProjectInfo): boolean {
  const parts = project.closingDate.split('/');

  if (parts.length !== 3) {
    return false;
  }

  const [day, month, year] = parts.map(Number);

  if (
    !Number.isInteger(day) ||
    !Number.isInteger(month) ||
    !Number.isInteger(year) ||
    day < 1 ||
    month < 1 ||
    month > 12
  ) {
    return false;
  }

  const closingDate = new Date(
    year,
    month - 1,
    day,
    23,
    59,
    59
  );

  const validDate =
    closingDate.getFullYear() === year &&
    closingDate.getMonth() === month - 1 &&
    closingDate.getDate() === day;

  const hasVacancies = Number(project.vacancies) > 0;

  return (
    validDate &&
    hasVacancies &&
    Date.now() <= closingDate.getTime()
  );
}

export function useBuscarViewModel(
  repository: BuscarRepository
) {
  const [searchText, setSearchText] = useState('');
  const [showAvailable, setShowAvailable] = useState(true);

  const [filters, setFilters] = useState<string[]>([]);
  const [projects, setProjects] = useState<ProjectInfo[]>([]);

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const requestId = useRef(0);

  // Consultar los proyectos registrados en Roble.
  const loadProjects = useCallback(async (): Promise<void> => {
    const currentRequest = ++requestId.current;

    setIsLoading(true);
    setErrorMessage('');

    try {
      const result = await repository.getProjects();

      if (currentRequest !== requestId.current) {
        return;
      }

      setProjects(result);

      console.log(
        '[BUSCAR] Proyectos cargados:',
        result.length
      );
    } catch (error) {
      if (currentRequest !== requestId.current) {
        return;
      }

      setProjects([]);

      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'No fue posible cargar los proyectos.'
      );

      console.error('[BUSCAR] Error:', error);
    } finally {
      if (currentRequest === requestId.current) {
        setIsLoading(false);
      }
    }
  }, [repository]);

  // Actualizar proyectos al entrar o regresar a Buscar.
  useFocusEffect(
    useCallback(() => {
      void loadProjects();

      return () => {
        requestId.current += 1;
      };
    }, [loadProjects])
  );

  // Comprobar la disponibilidad de un proyecto.
  const isProjectAvailable = useCallback(
    (project: ProjectInfo): boolean => {
      return checkAvailability(project);
    },
    []
  );

  // Aplicar la pestaña seleccionada y los filtros.
  const visibleProjects = useMemo(() => {
    return projects.filter(project => {
      const available = isProjectAvailable(project);

      if (showAvailable !== available) {
        return false;
      }

      if (filters.length === 0) {
        return true;
      }

      const searchableText = normalizeText([
        project.name,
        project.leader,
        project.area,
        project.description,
        project.keywords,
        ...project.requirements,
        ...project.roles,
      ].join(' '));

      return filters.every(filter =>
        searchableText.includes(normalizeText(filter))
      );
    });
  }, [projects, showAvailable, filters, isProjectAvailable]);

  // Cambiar entre Disponibles e Inspiración.
  const changeView = useCallback((value: boolean): void => {
    setShowAvailable(value);
  }, []);

  // Agregar un nuevo filtro de búsqueda.
  const addFilter = useCallback((): void => {
    const value = searchText.trim();

    if (!value) {
      return;
    }

    setFilters(current => {
      const exists = current.some(
        filter => normalizeText(filter) === normalizeText(value)
      );

      return exists ? current : [...current, value];
    });

    setSearchText('');
  }, [searchText]);

  // Eliminar un filtro seleccionado.
  const removeFilter = useCallback((filter: string): void => {
    setFilters(current =>
      current.filter(item => item !== filter)
    );
  }, []);

  // Limpiar todos los filtros.
  const clearFilters = useCallback((): void => {
    setFilters([]);
    setSearchText('');
  }, []);

  return {
    searchText,
    setSearchText,
    showAvailable,
    filters,
    projects,
    isLoading,
    errorMessage,
    visibleProjects,
    isProjectAvailable,
    changeView,
    addFilter,
    removeFilter,
    clearFilters,
    loadProjects,
    refreshProjects: loadProjects,
  };
}