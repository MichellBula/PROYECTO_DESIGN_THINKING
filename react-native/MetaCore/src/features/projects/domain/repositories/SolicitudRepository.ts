import type {
  DecisionSolicitud,
  ListadoSolicitudes,
  Solicitud,
} from '../entities/Solicitud';

export interface SolicitudRepository {

  obtenerSolicitudesEnviadas(
    idUsuario: number
  ): Promise<Solicitud[]>;

  obtenerSolicitudesRecibidas(
    idUsuario: number
  ): Promise<Solicitud[]>;

  obtenerSolicitudes(
    idUsuario: number
  ): Promise<ListadoSolicitudes>;

  responderSolicitud(
    robleId: string,
    idUsuario: number,
    decision: DecisionSolicitud
  ): Promise<void>;
}