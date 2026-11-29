import type {
  CrearSolicitudInput,
  DecisionSolicitud,
  ListadoSolicitudes,
  Solicitud,
} from '../../domain/entities/Solicitud';

import type {
  SolicitudRepository,
} from '../../domain/repositories/SolicitudRepository';

import type {
  SolicitudRemoteDataSource,
} from '../datasources/SolicitudRemoteDataSource';

import type {
  SolicitudCreateRemoteDataSource,
  RolPostulacion,
} from '../datasources/SolicitudCreateRemoteDataSource';

/**
 * Repositorio encargado de gestionar
 * las solicitudes de proyectos.
 */
export class SolicitudRepositoryImpl
  implements SolicitudRepository {

  constructor(
    private readonly dataSource: SolicitudRemoteDataSource,
    private readonly createDataSource?: SolicitudCreateRemoteDataSource
  ) {}

  // Obtener solicitudes enviadas.
  obtenerSolicitudesEnviadas(
    idUsuario: number
  ): Promise<Solicitud[]> {
    return this.dataSource
      .obtenerSolicitudesEnviadas(idUsuario);
  }

  // Obtener solicitudes recibidas.
  obtenerSolicitudesRecibidas(
    idUsuario: number
  ): Promise<Solicitud[]> {
    return this.dataSource
      .obtenerSolicitudesRecibidas(idUsuario);
  }

  // Obtener todas las solicitudes del usuario.
  obtenerSolicitudes(
    idUsuario: number
  ): Promise<ListadoSolicitudes> {
    return this.dataSource
      .obtenerSolicitudes(idUsuario);
  }

  // Obtener roles disponibles para postulación.
  obtenerRolesDisponibles(
    idProyecto: number
  ): Promise<RolPostulacion[]> {
    if (!this.createDataSource) {
      return Promise.reject(
        new Error('Datasource de creación no configurado.')
      );
    }

    return this.createDataSource
      .obtenerRolesDisponibles(idProyecto);
  }

  // Crear una nueva solicitud en Roble.
  crearSolicitud(
    idUsuario: number,
    datos: CrearSolicitudInput
  ): Promise<void> {
    if (!this.createDataSource) {
      return Promise.reject(
        new Error('Datasource de creación no configurado.')
      );
    }

    return this.createDataSource
      .crearSolicitud(idUsuario, datos);
  }

  // Aceptar o rechazar una solicitud recibida.
  responderSolicitud(
    robleId: string,
    idUsuario: number,
    decision: DecisionSolicitud
  ): Promise<void> {
    return this.dataSource.responderSolicitud(
      robleId,
      idUsuario,
      decision
    );
  }
}