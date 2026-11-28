import type { CreateProjectInput } from '../entities/CreateProjectInput';

import {
    isoDayNumber,
    todayIso,
} from '../utils/CalendarUtils';

export function validateCreateProject(
  input: CreateProjectInput
): string | null {

  if (!input.name.trim() || input.name.trim().length > 50) {
    return 'El nombre es obligatorio y debe tener máximo 50 caracteres.';
  }

  if (
    !input.description.trim() ||
    input.description.trim().length > 400
  ) {
    return 'Completa la descripción (máximo 400 caracteres).';
  }

  if (!input.category) {
    return 'Selecciona una categoría.';
  }

  if (
    !input.objective.trim() ||
    input.objective.trim().length > 300
  ) {
    return 'Completa el objetivo general (máximo 300 caracteres).';
  }

  const counts = Object.values(input.roleQuantities);

  if (
    counts.length === 0 ||
    counts.some(
      value =>
        !Number.isInteger(value) ||
        value < 1 ||
        value > 99
    )
  ) {
    return 'Selecciona al menos un rol e indica entre 1 y 99 personas por rol.';
  }

  if (!input.skills.length) {
    return 'Selecciona al menos una habilidad.';
  }

  if (
    !input.requirements.trim() ||
    input.requirements.trim().length > 300
  ) {
    return 'Completa los requisitos (máximo 300 caracteres).';
  }

  if (!input.projectType) {
    return 'Selecciona un tipo de proyecto.';
  }

  if (!input.startDate) {
    return 'Selecciona el inicio de la convocatoria.';
  }

  if (!input.closingDate) {
    return 'Selecciona el cierre de la convocatoria.';
  }

  const start = isoDayNumber(input.startDate);
  const end = isoDayNumber(input.closingDate);

  if (
    !Number.isFinite(start) ||
    !Number.isFinite(end)
  ) {
    return 'Las fechas no son válidas.';
  }

  if (start < isoDayNumber(todayIso())) {
    return 'El inicio no puede ser anterior a hoy.';
  }

  if (start > isoDayNumber('2035-12-24')) {
    return 'El inicio debe permitir al menos 7 días antes de 2036.';
  }

  if (end < start + 7) {
    return 'El cierre debe ser al menos 7 días después del inicio.';
  }

  if (end > isoDayNumber('2035-12-31')) {
    return 'El cierre no puede superar el año 2035.';
  }

  return null;
}