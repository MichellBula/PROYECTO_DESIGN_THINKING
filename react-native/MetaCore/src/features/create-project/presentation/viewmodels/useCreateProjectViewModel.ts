import { useState } from 'react';

import {
    emptyProjectInput,
    type CreateProjectInput,
    type CreateProjectResult,
} from '../../domain/entities/CreateProjectInput';

import {
    addCalendarDays,
} from '../../domain/utils/CalendarUtils';

import {
    validateCreateProject,
} from '../../domain/services/CreateProjectValidator';

type CreateProjectAction = (
  input: CreateProjectInput
) => CreateProjectResult;

export function useCreateProjectViewModel(
  createProject: CreateProjectAction
) {
  const [form, setForm] = useState(emptyProjectInput);

  const [error, setError] =
    useState<string | null>(null);

  const [publishedName, setPublishedName] =
    useState<string | null>(null);

  const [confirmationOpen, setConfirmationOpen] =
    useState(false);

  // Actualizar un campo del formulario.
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

  // Cambiar la fecha de inicio.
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

  // Validar el formulario antes de publicar.
  function requestPublication() {
    const validationError = validateCreateProject(form);

    if (validationError) {
      setError(validationError);
      return;
    }

    setConfirmationOpen(true);
  }

  // Publicar el proyecto.
  function publishProject() {
    setConfirmationOpen(false);

    const result = createProject(form);

    if (!result.ok) {
      setError(result.message);
      return;
    }

    setPublishedName(form.name.trim());
    setForm(emptyProjectInput());
    setError(null);
  }

  // Exponer los estados y operaciones a la pantalla.
  return {
    form,
    error,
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