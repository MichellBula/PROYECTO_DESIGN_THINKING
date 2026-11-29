import type {
  CrearSolicitudInput,
  DecisionSolicitud,
  ListadoSolicitudes,
  Solicitud,
} from '../entities/Solicitud';

import type {
  RolPostulacion,
} from '../../data/datasources/SolicitudCreateRemoteDataSource';

// Permite importar RolPostulacion desde SolicitudRepository.
export type {
  RolPostulacion,
} from '../../data/datasources/SolicitudCreateRemoteDataSource';

/**
 * Contrato para gestionar las solicitudes
 * de participación en proyectos.
 */
export interface SolicitudRepository {

  // Obtener solicitudes enviadas.
  obtenerSolicitudesEnviadas(
    idUsuario: number
  ): Promise<Solicitud[]>;

  // Obtener solicitudes recibidas.
  obtenerSolicitudesRecibidas(
    idUsuario: number
  ): Promise<Solicitud[]>;

  // Obtener todas las solicitudes del usuario.
  obtenerSolicitudes(
    idUsuario: number
  ): Promise<ListadoSolicitudes>;

  // Responder una solicitud recibida.
  responderSolicitud(
    robleId: string,
    idUsuario: number,
    decision: DecisionSolicitud
  ): Promise<void>;

  // Obtener roles disponibles para postularse.
  obtenerRolesDisponibles(
    idProyecto: number
  ): Promise<RolPostulacion[]>;

  // Crear una solicitud de participación.
  crearSolicitud(
    idUsuario: number,
    datos: CrearSolicitudInput
  ): Promise<void>;
}