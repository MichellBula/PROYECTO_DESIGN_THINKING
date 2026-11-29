import type { RobleApiClient } from 'roble-client';

import type {
    CrearEtapaInput,
    Etapa,
} from '../../domain/entities/Etapa';

type RegistroRoble = Record<string, unknown>;

export class EtapaRemoteDataSource {
  private static readonly MAX_INTENTOS = 5;

  constructor(
    private readonly roble: RobleApiClient
  ) {}

  private entero(valor: unknown): number | null {
    if (
      valor === null ||
      valor === undefined ||
      !/^\d+$/.test(String(valor).trim())
    ) {
      return null;
    }

    const numero = Number(valor);

    return Number.isSafeInteger(numero)
      ? numero
      : null;
  }

  private texto(valor: unknown): string {
    return typeof valor === 'string'
      ? valor.trim()
      : '';
  }

  private mapearEtapa(
    registro: RegistroRoble
  ): Etapa {

    const idEtapa = this.entero(
      registro['id_etapa']
    );

    const idProyecto = this.entero(
      registro['id_proyecto']
    );

    const orden = this.entero(
      registro['orden']
    );

    if (
      idEtapa === null ||
      idProyecto === null ||
      orden === null
    ) {
      throw new Error(
        'La etapa contiene datos inválidos.'
      );
    }

    return {
      idEtapa,
      idProyecto,
      orden,

      nombreEtapa:
        this.texto(registro['nombre_etapa']) ||
        'Etapa sin nombre',
    };
  }

  // ======================================================
  // USUARIO AUTENTICADO
  // ======================================================

  private async obtenerIdUsuario():
    Promise<number> {

    const usuarioAuth =
      await this.roble.currentUser();

    if (!usuarioAuth?.userId) {
      throw new Error(
        'Debes iniciar sesión.'
      );
    }

    const usuarios = await this.roble.read(
      'usuario',
      {
        id_autenticador: usuarioAuth.userId,
      }
    );

    if (usuarios.length !== 1) {
      throw new Error(
        'No se encontró un perfil válido.'
      );
    }

    const idUsuario = this.entero(
      usuarios[0]['id_usuario']
    );

    if (idUsuario === null) {
      throw new Error(
        'El usuario no tiene un identificador válido.'
      );
    }

    return idUsuario;
  }

  // ======================================================
  // CONSULTAR PROYECTO
  // ======================================================

  private async obtenerProyecto(
    idProyecto: number
  ): Promise<RegistroRoble> {

    if (
      !Number.isSafeInteger(idProyecto) ||
      idProyecto <= 0
    ) {
      throw new Error(
        'El identificador del proyecto no es válido.'
      );
    }

    const proyectos = await this.roble.read(
      'proyecto',
      {
        id_proyecto: idProyecto,
      }
    );

    if (proyectos.length !== 1) {
      throw new Error(
        'No se encontró el proyecto.'
      );
    }

    return proyectos[0];
  }

  // ======================================================
  // VALIDAR PERTENENCIA AL PROYECTO
  // ======================================================

  private async verificarPertenencia(
    idProyecto: number
  ): Promise<boolean> {

    const proyecto =
      await this.obtenerProyecto(idProyecto);

    const idUsuario =
      await this.obtenerIdUsuario();

    const idCreador = this.entero(
      proyecto['id_creador']
    );

    if (idCreador === null) {
      throw new Error(
        'El proyecto no tiene un creador válido.'
      );
    }

    if (idUsuario === idCreador) {
      return true;
    }

    const integrantes = await this.roble.read(
      'integrantes',
      {
        id_proyecto: idProyecto,
        id_usuario: idUsuario,
      }
    );

    if (integrantes.length === 0) {
      throw new Error(
        'No perteneces a este proyecto.'
      );
    }

    return false;
  }

  // ======================================================
  // PERMISO PARA CREAR ETAPAS
  // ======================================================

  async puedeCrearEtapa(
    idProyecto: number
  ): Promise<boolean> {

    return this.verificarPertenencia(
      idProyecto
    );
  }

  // ======================================================
  // OBTENER SIGUIENTE ID
  // ======================================================

  private async obtenerSiguienteId():
    Promise<number> {

    const etapas =
      await this.roble.read('etapa_proyecto');

    let mayorId = 0;

    for (const etapa of etapas) {
      const id = this.entero(
        etapa['id_etapa']
      );

      if (id !== null && id > mayorId) {
        mayorId = id;
      }
    }

    return mayorId + 1;
  }

  // ======================================================
  // OBTENER SIGUIENTE ORDEN
  // ======================================================

  private async obtenerSiguienteOrden(
    idProyecto: number
  ): Promise<number> {

    const etapas = await this.roble.read(
      'etapa_proyecto',
      {
        id_proyecto: idProyecto,
      }
    );

    let mayorOrden = 0;

    for (const etapa of etapas) {
      const orden = this.entero(
        etapa['orden']
      );

      if (
        orden !== null &&
        orden > mayorOrden
      ) {
        mayorOrden = orden;
      }
    }

    return mayorOrden + 1;
  }

  // ======================================================
  // CONSULTAR ETAPAS DE UN PROYECTO
  // ======================================================

  async obtenerEtapasPorProyecto(
    idProyecto: number
  ): Promise<Etapa[]> {

    await this.verificarPertenencia(
      idProyecto
    );

    const registros = await this.roble.read(
      'etapa_proyecto',
      {
        id_proyecto: idProyecto,
      }
    );

    return registros
      .map(registro =>
        this.mapearEtapa(registro)
      )
      .sort(
        (a, b) => a.orden - b.orden
      );
  }

  // ======================================================
  // CONSULTAR ETAPA POR ID
  // ======================================================

  async obtenerEtapaPorId(
    idEtapa: number
  ): Promise<Etapa | null> {

    if (
      !Number.isSafeInteger(idEtapa) ||
      idEtapa <= 0
    ) {
      throw new Error(
        'El identificador de la etapa no es válido.'
      );
    }

    const registros = await this.roble.read(
      'etapa_proyecto',
      {
        id_etapa: idEtapa,
      }
    );

    if (registros.length === 0) {
      return null;
    }

    if (registros.length !== 1) {
      throw new Error(
        'Se encontraron etapas con identificadores duplicados.'
      );
    }

    const etapa = this.mapearEtapa(
      registros[0]
    );

    await this.verificarPertenencia(
      etapa.idProyecto
    );

    return etapa;
  }

  // ======================================================
  // CREAR ETAPA
  // ======================================================

  async crearEtapa(
    datos: CrearEtapaInput
  ): Promise<Etapa> {

    const nombreEtapa =
      datos.nombreEtapa.trim();

    if (!nombreEtapa) {
      throw new Error(
        'El nombre de la etapa es obligatorio.'
      );
    }

    const esLider =
      await this.verificarPertenencia(
        datos.idProyecto
      );

    if (!esLider) {
      throw new Error(
        'Solo el líder del proyecto puede crear etapas.'
      );
    }

    for (
      let intento = 1;
      intento <= EtapaRemoteDataSource.MAX_INTENTOS;
      intento++
    ) {

      const idEtapa =
        await this.obtenerSiguienteId();

      const orden =
        await this.obtenerSiguienteOrden(
          datos.idProyecto
        );

      const payload = {
        id_etapa: idEtapa,
        id_proyecto: datos.idProyecto,
        nombre_etapa: nombreEtapa,
        orden,
      };

      let resultado: RegistroRoble;

      try {
        resultado = await this.roble.create(
          'etapa_proyecto',
          payload
        );

      } catch (error) {

        const existentes = await this.roble.read(
          'etapa_proyecto',
          {
            id_etapa: idEtapa,
          }
        );

        if (existentes.length !== 1) {
          throw error;
        }

        const existente = existentes[0];

        const coincide =
          this.entero(existente['id_proyecto']) ===
            datos.idProyecto &&
          this.texto(existente['nombre_etapa']) ===
            nombreEtapa &&
          this.entero(existente['orden']) === orden;

        if (coincide) {
          throw new Error(
            'Existe una etapa con los mismos datos. ' +
            'Actualiza el listado antes de reintentar.'
          );
        }

        if (
          intento ===
          EtapaRemoteDataSource.MAX_INTENTOS
        ) {
          throw error;
        }

        continue;
      }

      return this.mapearEtapa(resultado);
    }

    throw new Error(
      'No fue posible crear la etapa.'
    );
  }
}