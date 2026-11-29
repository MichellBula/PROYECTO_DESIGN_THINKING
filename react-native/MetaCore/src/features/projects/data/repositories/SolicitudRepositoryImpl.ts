import type {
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

export class SolicitudRepositoryImpl
  implements SolicitudRepository {

  constructor(
    private readonly dataSource:
      SolicitudRemoteDataSource
  ) {}

  obtenerSolicitudesEnviadas(
    idUsuario: number
  ): Promise<Solicitud[]> {

    return this.dataSource
      .obtenerSolicitudesEnviadas(idUsuario);
  }

  obtenerSolicitudesRecibidas(
    idUsuario: number
  ): Promise<Solicitud[]> {

    return this.dataSource
      .obtenerSolicitudesRecibidas(idUsuario);
  }

  obtenerSolicitudes(
    idUsuario: number
  ): Promise<ListadoSolicitudes> {

    return this.dataSource
      .obtenerSolicitudes(idUsuario);
  }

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