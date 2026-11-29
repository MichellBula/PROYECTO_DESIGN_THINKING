export type EstadoSolicitud =
  'pendiente' | 'aceptado' | 'rechazado';

export type DecisionSolicitud =
  'aceptado' | 'rechazado';

export interface Solicitud {
  robleId: string;
  idSolicitud: number;

  idProyecto: number;
  nombreProyecto: string;

  idCreador: number;
  nombreLider: string;

  idUsuario: number;
  nombreSolicitante: string;
  correoSolicitante: string;
  carreraSolicitante: string;
  semestreSolicitante: number | null;

  idProyectoRol: number;
  idRol: number | null;
  nombreRol: string;

  comentario: string;
  estado: EstadoSolicitud;

  fechaEnviada: string;
  fechaRespuesta: string | null;
}

export interface ListadoSolicitudes {
  enviadas: Solicitud[];
  recibidas: Solicitud[];
}

export interface CrearSolicitudInput {
  idProyecto: number;
  idProyectoRol: number;
  comentario: string;
}