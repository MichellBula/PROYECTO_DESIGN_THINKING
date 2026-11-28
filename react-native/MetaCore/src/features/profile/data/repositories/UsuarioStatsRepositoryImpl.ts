import type {
    IntegranteStats,
    ProyectoStats,
    UsuarioStats,
    UsuarioStatsRegistro,
} from '../../domain/entities/UsuarioStats';

import type {
    UsuarioStatsRepository,
} from '../../domain/repositories/UsuarioStatsRepository';

import type {
    UsuarioStatsRemoteDataSource,
} from '../datasources/UsuarioStatsRemoteDataSource';

export class UsuarioStatsRepositoryImpl
  implements UsuarioStatsRepository {

  constructor(
    private readonly datasource:
      UsuarioStatsRemoteDataSource
  ) {}

  obtenerProyectosCreados(
    idUsuario: number
  ): Promise<ProyectoStats[]> {

    return this.datasource
      .obtenerProyectosCreados(idUsuario);
  }

  obtenerIntegrantesPorUsuario(
    idUsuario: number
  ): Promise<IntegranteStats[]> {

    return this.datasource
      .obtenerIntegrantesPorUsuario(idUsuario);
  }

  obtenerTodosLosProyectos():
    Promise<ProyectoStats[]> {

    return this.datasource
      .obtenerTodosLosProyectos();
  }

  obtenerProyectosPorId(
    idProyecto: number
  ): Promise<ProyectoStats[]> {

    return this.datasource
      .obtenerProyectosPorId(idProyecto);
  }

  obtenerIntegrantesPorProyecto(
    idProyecto: number
  ): Promise<IntegranteStats[]> {

    return this.datasource
      .obtenerIntegrantesPorProyecto(idProyecto);
  }

  obtenerUsuariosPorId(
    idUsuario: number
  ): Promise<UsuarioStatsRegistro[]> {

    return this.datasource
      .obtenerUsuariosPorId(idUsuario);
  }

  actualizarEstadisticas(
    robleId: string,
    stats: UsuarioStats
  ): Promise<void> {

    return this.datasource
      .actualizarEstadisticas(robleId, stats);
  }
}