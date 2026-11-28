import type {
    IntegranteStats,
    ProyectoStats,
    UsuarioStats,
    UsuarioStatsRegistro,
} from '../entities/UsuarioStats';

export interface UsuarioStatsRepository {

  obtenerProyectosCreados(
    idUsuario: number
  ): Promise<ProyectoStats[]>;

  obtenerIntegrantesPorUsuario(
    idUsuario: number
  ): Promise<IntegranteStats[]>;

  obtenerTodosLosProyectos():
    Promise<ProyectoStats[]>;

  obtenerProyectosPorId(
    idProyecto: number
  ): Promise<ProyectoStats[]>;

  obtenerIntegrantesPorProyecto(
    idProyecto: number
  ): Promise<IntegranteStats[]>;

  obtenerUsuariosPorId(
    idUsuario: number
  ): Promise<UsuarioStatsRegistro[]>;

  actualizarEstadisticas(
    robleId: string,
    stats: UsuarioStats
  ): Promise<void>;
}