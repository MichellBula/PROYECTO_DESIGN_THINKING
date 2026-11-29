import type { RobleApiClient } from 'roble-client';

import type {
    CrearEventoInput,
    Evento,
    ListadoEventos,
} from '../../domain/entities/Evento';

type RegistroRoble = Record<string, unknown>;

export class EventoRemoteDataSource {
  private static readonly MAX_INTENTOS = 5;

  constructor(private readonly roble: RobleApiClient) {}

  private entero(valor: unknown): number | null {
    if (
      typeof valor !== 'number' &&
      typeof valor !== 'string'
    ) {
      return null;
    }

    const texto = String(valor).trim();

    if (!/^[+-]?\d+$/.test(texto)) {
      return null;
    }

    const numero = Number(texto);

    return Number.isSafeInteger(numero) ? numero : null;
  }

  private texto(valor: unknown): string {
    return typeof valor === 'string'
      ? valor.trim()
      : '';
  }

  private fecha(valor: unknown): Date | null {
    if (
      typeof valor !== 'string' &&
      typeof valor !== 'number'
    ) {
      return null;
    }

    const fecha =
      typeof valor === 'number'
        ? new Date(valor)
        : new Date(valor);

    return Number.isNaN(fecha.getTime())
      ? null
      : fecha;
  }

  // Convertir un registro de Roble a la entidad Evento.

  private mapearEvento(registro: RegistroRoble): Evento {
    const robleId = this.texto(registro['_id']);

    const idEvento = this.entero(
      registro['id_evento']
    );

    const idProyecto = this.entero(
      registro['id_proyecto']
    );

    const fechaInicio = this.fecha(
      registro['fecha_inicio']
    );

    const fechaFinal = this.fecha(
      registro['fecha_final']
    );

    if (
      !robleId ||
      idEvento === null ||
      idProyecto === null ||
      fechaInicio === null ||
      fechaFinal === null
    ) {
      throw new Error(
        'El evento contiene datos inválidos.'
      );
    }

    return {
      robleId,
      idEvento,
      idProyecto,

      nombre:
        this.texto(registro['nombre']) || 'Sin nombre',

      tipoEvento:
        this.texto(registro['tipo_evento']) || 'Evento',

      descripcion:
        this.texto(registro['descripcion']),

      fechaInicio,
      fechaFinal,
    };
  }

  // Obtener el ID del usuario autenticado.

  private async obtenerIdUsuarioAutenticado():
    Promise<number> {

    const usuarioAuth =
      await this.roble.currentUser();

    if (!usuarioAuth?.userId) {
      throw new Error(
        'No fue posible obtener el usuario autenticado.'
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
        'No existe un perfil único asociado a la cuenta.'
      );
    }

    const idUsuario = this.entero(
      usuarios[0]['id_usuario']
    );

    if (idUsuario === null) {
      throw new Error(
        'El perfil de usuario no tiene un ID válido.'
      );
    }

    return idUsuario;
  }

  // Consultar el creador del proyecto.

  private async obtenerIdCreadorDelProyecto(
    idProyecto: number
  ): Promise<number> {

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
        `No se encontró el proyecto ${idProyecto}.`
      );
    }

    const idCreador = this.entero(
      proyectos[0]['id_creador']
    );

    if (idCreador === null) {
      throw new Error(
        'El proyecto no tiene un creador válido.'
      );
    }

    return idCreador;
  }

  // Generar el siguiente ID del evento.

  private async obtenerSiguienteId():
    Promise<number> {

    const eventos = await this.roble.read('evento');

    let mayorId = 0;

    for (const evento of eventos) {
      const id = this.entero(
        evento['id_evento']
      );

      if (id !== null && id > mayorId) {
        mayorId = id;
      }
    }

    const siguienteId = mayorId + 1;

    if (!Number.isSafeInteger(siguienteId)) {
      throw new Error(
        'No se pudo generar un identificador válido.'
      );
    }

    return siguienteId;
  }

  // Consultar eventos de un proyecto.

  async obtenerEventosPorProyecto(
    idProyecto: number
  ): Promise<ListadoEventos> {

    const idCreador =
      await this.obtenerIdCreadorDelProyecto(
        idProyecto
      );

    const idUsuario =
      await this.obtenerIdUsuarioAutenticado();

    const registros = await this.roble.read(
      'evento',
      {
        id_proyecto: idProyecto,
      }
    );

    const eventos: Evento[] = [];

    for (const registro of registros) {
      try {
        eventos.push(
          this.mapearEvento(registro)
        );
      } catch (error) {
        console.warn(
          'Se encontró un evento inválido.',
          error
        );
      }
    }

    eventos.sort(
      (a, b) =>
        a.fechaInicio.getTime() -
        b.fechaInicio.getTime()
    );

    return {
      eventos,
      puedeCrear: idUsuario === idCreador,
    };
  }

  // Consultar un evento individual.

  async obtenerEventoPorId(
    idEvento: number
  ): Promise<Evento | null> {

    if (
      !Number.isSafeInteger(idEvento) ||
      idEvento <= 0
    ) {
      throw new Error(
        'El identificador del evento no es válido.'
      );
    }

    await this.obtenerIdUsuarioAutenticado();

    const eventos = await this.roble.read(
      'evento',
      {
        id_evento: idEvento,
      }
    );

    if (eventos.length === 0) {
      return null;
    }

    if (eventos.length !== 1) {
      throw new Error(
        'Se encontraron eventos con identificadores duplicados.'
      );
    }

    return this.mapearEvento(eventos[0]);
  }

  // Crear un evento.

  async crearEvento(
    datos: CrearEventoInput
  ): Promise<Evento> {

    const nombre = datos.nombre.trim();
    const tipoEvento = datos.tipoEvento.trim();
    const descripcion = datos.descripcion.trim();

    if (!nombre) {
      throw new Error(
        'El nombre del evento no puede estar vacío.'
      );
    }

    if (!tipoEvento) {
      throw new Error(
        'El tipo de evento no puede estar vacío.'
      );
    }

    if (!descripcion) {
      throw new Error(
        'La descripción no puede estar vacía.'
      );
    }

    if (
      Number.isNaN(datos.fechaInicio.getTime()) ||
      Number.isNaN(datos.fechaFinal.getTime())
    ) {
      throw new Error(
        'Las fechas ingresadas no son válidas.'
      );
    }

    if (
      datos.fechaFinal.getTime() <
      datos.fechaInicio.getTime()
    ) {
      throw new Error(
        'La fecha final no puede ser anterior a la fecha de inicio.'
      );
    }

    // Verificar que el usuario sea el creador.

    const idCreador =
      await this.obtenerIdCreadorDelProyecto(
        datos.idProyecto
      );

    const idUsuario =
      await this.obtenerIdUsuarioAutenticado();

    if (idUsuario !== idCreador) {
      throw new Error(
        'Solo el creador del proyecto puede crear eventos.'
      );
    }

    // Crear el evento en Roble.

    for (
      let intento = 1;
      intento <= EventoRemoteDataSource.MAX_INTENTOS;
      intento++
    ) {

      const idEvento =
        await this.obtenerSiguienteId();

      const registro = {
        id_evento: idEvento,
        id_proyecto: datos.idProyecto,
        nombre,
        tipo_evento: tipoEvento,
        descripcion,

        fecha_inicio:
          datos.fechaInicio.toISOString(),

        fecha_final:
          datos.fechaFinal.toISOString(),
      };

      let resultado: RegistroRoble;

      try {
        resultado = await this.roble.create(
          'evento',
          registro
        );

      } catch (error) {

        // Comprobar si el ID fue ocupado.

        const existentes = await this.roble.read(
          'evento',
          {
            id_evento: idEvento,
          }
        );

        if (existentes.length !== 1) {
          throw error;
        }

        const existente = existentes[0];

        const coincide =
          this.entero(existente['id_proyecto']) ===
            datos.idProyecto &&
          this.texto(existente['nombre']) === nombre &&
          this.texto(existente['tipo_evento']) === tipoEvento &&
          this.texto(existente['descripcion']) === descripcion &&
          this.fecha(existente['fecha_inicio'])?.getTime() ===
            datos.fechaInicio.getTime() &&
          this.fecha(existente['fecha_final'])?.getTime() ===
            datos.fechaFinal.getTime();

        if (coincide) {
          // Evitar repetir una creación cuyo resultado es incierto.
          throw new Error(
            'Existe un evento con los mismos datos. ' +
            'Actualiza el calendario antes de reintentar.'
          );
        }

        if (
          intento ===
          EventoRemoteDataSource.MAX_INTENTOS
        ) {
          throw error;
        }

        continue;
      }

      return this.mapearEvento(resultado);
    }

    throw new Error(
      'No fue posible crear el evento.'
    );
  }
}