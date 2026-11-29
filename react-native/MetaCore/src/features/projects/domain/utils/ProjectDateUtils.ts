export function formatClosingDate(
  iso: string
): string {
  if (!iso) {
    return 'Sin fecha registrada';
  }

  const fecha = iso.trim().split('T')[0];

  const [year, month, day] = fecha.split('-');

  if (!year || !month || !day) {
    return 'Fecha no válida';
  }

  return `${day}/${month}/${year}`;
}