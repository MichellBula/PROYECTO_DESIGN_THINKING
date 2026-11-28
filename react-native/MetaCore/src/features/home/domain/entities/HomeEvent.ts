export type EventKind =
  | 'avance'
  | 'reunion'
  | 'tarea';

export type HomeEvent = {
  id: string;
  title: string;
  dateLabel: string;
  projectName: string;
  kind: EventKind;
};