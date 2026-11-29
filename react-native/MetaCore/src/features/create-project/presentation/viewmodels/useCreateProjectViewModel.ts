import { useRef, useState } from 'react';

import { useDI } from '@/core/di/DIProvider';
import { TOKENS } from '@/core/di/tokens';

import { useAuth } from '@/features/auth/presentation/hooks/useAuth';

import {
  emptyProjectInput,
  type CreateProjectInput,
} from '../../domain/entities/CreateProjectInput';

import {
  addCalendarDays,
} from '../../domain/utils/CalendarUtils';

import {
  validateCreateProject,
} from '../../domain/services/CreateProjectValidator';

/**
 * Controla el formulario y la publicación
 * de proyectos mediante Roble.
 */
export function useCreateProjectViewModel() {

  const repository = useDI().resolve(
    TOKENS.CreateProjectRepository
  );

  const { idUsuario } = useAuth();

  // ESTADOS

  const [form, setForm] = useState(emptyProjectInput);

  const [error, setError] = useState<string | null>(null);

  const [publishedName, setPublishedName] =
    useState<string | null>(null);

  const [confirmationOpen, setConfirmationOpen] =
    useState(false);

  const [loading, setLoading] = useState(false);

  const publishingRef = useRef(false);

  // ACTUALIZAR CAMPOS

  function updateField<K extends keyof CreateProjectInput>(
    key: K,
    value: CreateProjectInput[K]
  ) {
    setError(null);

    setForm(current => ({
      ...current,
      [key]: value,
    }));
  }

  // CAMBIAR FECHA DE INICIO

  function changeStartDate(value: string) {
    setError(null);

    setForm(current => ({
      ...current,

      startDate: value,

      closingDate:
        current.closingDate &&
        current.closingDate >= addCalendarDays(value, 7)
          ? current.closingDate
          : null,
    }));
  }

  // VALIDAR ANTES DE PUBLICAR

  function requestPublication() {
    if (publishingRef.current) return;

    const validationError = validateCreateProject(form);

    if (validationError) {
      setError(validationError);
      return;
    }

    if (idUsuario === null) {
      setError(
        'Debes iniciar sesión y tener un perfil para publicar.'
      );
      return;
    }

    setError(null);
    setConfirmationOpen(true);
  }

  // PUBLICAR EN ROBLE

  async function publishProject(): Promise<void> {
    if (publishingRef.current) return;

    const validationError = validateCreateProject(form);

    if (validationError) {
      setError(validationError);
      setConfirmationOpen(false);
      return;
    }

    if (idUsuario === null) {
      setError('No se encontró un usuario autenticado.');
      setConfirmationOpen(false);
      return;
    }

    publishingRef.current = true;
    setLoading(true);
    setError(null);
    setConfirmationOpen(false);

    const nombreProyecto = form.name.trim();

    try {
      const result = await repository.createProject(
        form,
        idUsuario
      );

      if (!result.ok) {
        setError(result.message);
        return;
      }

      setPublishedName(nombreProyecto);
      setForm(emptyProjectInput());
      setError(null);

    } catch (caught) {
      const message = caught instanceof Error
        ? caught.message
        : 'No fue posible publicar el proyecto.';

      setError(message);

    } finally {
      publishingRef.current = false;
      setLoading(false);
    }
  }

  // ESTADOS Y FUNCIONES DISPONIBLES

  return {
    form,
    error,
    loading,
    publishedName,
    setPublishedName,
    confirmationOpen,
    setConfirmationOpen,
    updateField,
    changeStartDate,
    requestPublication,
    publishProject,
  };
}