export function formatClosingDate(
  iso: string
): string {
  const [year, month, day] = iso.split('-');

  return `${day}/${month}/${year}`;
}