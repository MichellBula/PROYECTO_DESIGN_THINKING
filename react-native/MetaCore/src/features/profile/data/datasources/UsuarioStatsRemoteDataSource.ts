import type { RobleApiClient } from 'roble-client';

import type {
    IntegranteStats,
    ProyectoStats,
    UsuarioStats,
    UsuarioStatsRegistro,
} from '../../domain/entities/UsuarioStats';

type RegistroRoble = Record<string, unknown>;

export class UsuarioStatsRemoteDataSource {

  constructor(
    private readonly roble: RobleApiClient
  ) {}

  // Convertir un valor a entero cuando es válido.
  private convertirEntero(
    valor: unknown
  ): number | null {

    if (valor === null || valor === undefined) {
      return null;
    }

    const texto = String(valor).trim();

    if (!/^[+-]?\d+$/.test(texto)) {
      return null;
    }

    const numero = Number(texto);

    return Number.isSafeInteger(numero)
      ? numero
      : null;
  }

  // Convertir un valor a decimal cuando es válido.
  private convertirDecimal(
    valor: unknown
  ): number | null {

    if (
      valor === null ||
      valor === undefined ||
      (
        typeof valor !== 'string' &&
        typeof valor !== 'number'
      )
    ) {
      return null;
    }

    if (String(valor).trim() === '') {
      return null;
    }

    const numero = Number(valor);

    return Number.isFinite(numero)
      ? numero
      : null;
  }

  // Transformar registros de proyectos.
  private mapearProyecto(
    registro: RegistroRoble
  ): ProyectoStats {

    return {
      idProyecto: this.convertirEntero(
        registro['id_proyecto']
      ),

      idCreador: this.convertirEntero(
        registro['id_creador']
      ),

      calificacion: this.convertirDecimal(
        registro['calificacion']
      ),
    };
  }

  // Transformar registros de integrantes.
  private mapearIntegrante(
    registro: RegistroRoble
  ): IntegranteStats {

    return {
      idProyecto: this.convertirEntero(
        registro['id_proyecto']
      ),

      idUsuario: this.convertirEntero(
        registro['id_usuario']
      ),
    };
  }

  // Transformar registros de usuarios.
  private mapearUsuario(
    registro: RegistroRoble
  ): UsuarioStatsRegistro {

    return {
      robleId:
        registro['_id'] === null ||
        registro['_id'] === undefined
          ? ''
          : String(registro['_id']),
    };
  }

  async obtenerProyectosCreados(
    idUsuario: number
  ): Promise<ProyectoStats[]> {

    const proyectos = await this.roble.read(
      'proyecto',
      { id_creador: idUsuario }
    );

    return proyectos.map(registro =>
      this.mapearProyecto(registro)
    );
  }

  async obtenerIntegrantesPorUsuario(
    idUsuario: number
  ): Promise<IntegranteStats[]> {

    const integrantes = await this.roble.read(
      'integrantes',
      { id_usuario: idUsuario }
    );

    return integrantes.map(registro =>
      this.mapearIntegrante(registro)
    );
  }

  async obtenerTodosLosProyectos():
    Promise<ProyectoStats[]> {

    const proyectos = await this.roble.read(
      'proyecto'
    );

    return proyectos.map(registro =>
      this.mapearProyecto(registro)
    );
  }

  async obtenerProyectosPorId(
    idProyecto: number
  ): Promise<ProyectoStats[]> {

    const proyectos = await this.roble.read(
      'proyecto',
      { id_proyecto: idProyecto }
    );

    return proyectos.map(registro =>
      this.mapearProyecto(registro)
    );
  }

  async obtenerIntegrantesPorProyecto(
    idProyecto: number
  ): Promise<IntegranteStats[]> {

    const integrantes = await this.roble.read(
      'integrantes',
      { id_proyecto: idProyecto }
    );

    return integrantes.map(registro =>
      this.mapearIntegrante(registro)
    );
  }

  async obtenerUsuariosPorId(
    idUsuario: number
  ): Promise<UsuarioStatsRegistro[]> {

    const usuarios = await this.roble.read(
      'usuario',
      { id_usuario: idUsuario }
    );

    return usuarios.map(registro =>
      this.mapearUsuario(registro)
    );
  }

  async actualizarEstadisticas(
    robleId: string,
    stats: UsuarioStats
  ): Promise<void> {

    await this.roble.update(
      'usuario',
      robleId,
      {
        numero_proyectos: stats.numeroProyectos,

        calificacion_usuario:
          stats.calificacionUsuario,
      }
    );
  }
}