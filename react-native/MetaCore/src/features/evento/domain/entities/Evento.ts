export interface CrearEventoInput {
  idProyecto: number;
  nombre: string;
  tipoEvento: string;
  descripcion: string;
  fechaInicio: Date;
  fechaFinal: Date;
}

export interface Evento extends CrearEventoInput {
  robleId: string;
  idEvento: number;
}

export interface ListadoEventos {
  eventos: Evento[];
  puedeCrear: boolean;
}