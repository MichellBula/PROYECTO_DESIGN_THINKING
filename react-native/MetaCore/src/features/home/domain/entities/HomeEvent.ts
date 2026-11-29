// Tipos de eventos que puede representar el Home
export type EventKind =
  | 'avance'
  | 'reunion'
  | 'tarea'
  | 'evento';

// Información de un evento
export type HomeEvent = {
  id: string;
  title: string;
  dateLabel: string;
  projectName: string;
  kind: EventKind;
  typeLabel?: string;
};