import type { RobleApiClient } from 'roble-client';

import type {
  DecisionSolicitud,
  EstadoSolicitud,
  ListadoSolicitudes,
  Solicitud,
} from '../../domain/entities/Solicitud';

type RegistroRoble = Record<string, unknown>;

export class SolicitudRemoteDataSource {

  constructor(private readonly roble: RobleApiClient) {}

  // Convertir valores de Roble.

  private texto(valor: unknown): string {
    return typeof valor === 'string' ? valor.trim() : '';
  }

  private entero(valor: unknown): number | null {
    if (
      typeof valor !== 'string' &&
      typeof valor !== 'number'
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

  private estado(valor: unknown): EstadoSolicitud {
    const estado = this.texto(valor).toLowerCase();

    if (
      estado === 'pendiente' ||
      estado === 'aceptado' ||
      estado === 'rechazado'
    ) {
      return estado;
    }

    throw new Error(`Estado no reconocido: ${estado}`);
  }

  // Obtener identificadores únicos.

  private obtenerIds(
    registros: RegistroRoble[],
    campo: string
  ): number[] {
    return [
      ...new Set(
        registros
          .map(registro => this.entero(registro[campo]))
          .filter((id): id is number => id !== null)
      ),
    ];
  }

  // Consultar registros por identificador.

  private async consultarPorIds(
    tabla: string,
    campo: string,
    ids: number[]
  ): Promise<RegistroRoble[]> {

    const resultados = await Promise.all(
      ids.map(id => this.roble.read(tabla, { [campo]: id }))
    );

    return resultados.flat();
  }

  // Transformar registros de Roble en solicitudes.

  private mapearSolicitud(
    registro: RegistroRoble,
    proyectos: RegistroRoble[],
    usuarios: RegistroRoble[],
    proyectoRoles: RegistroRoble[],
    roles: RegistroRoble[]
  ): Solicitud {

    const robleId = this.texto(registro['_id']);
    const idSolicitud = this.entero(registro['id_solicitud']);
    const idProyecto = this.entero(registro['id_proyecto']);
    const idUsuario = this.entero(registro['id_usuario']);
    const idProyectoRol = this.entero(registro['id_proyecto_rol']);

    if (
      !robleId ||
      idSolicitud === null ||
      idProyecto === null ||
      idUsuario === null ||
      idProyectoRol === null
    ) {
      throw new Error('La solicitud contiene identificadores inválidos.');
    }

    const proyecto = proyectos.find(
      p => this.entero(p['id_proyecto']) === idProyecto
    );

    if (!proyecto) {
      throw new Error(`No se encontró el proyecto ${idProyecto}.`);
    }

    const idCreador = this.entero(proyecto['id_creador']);

    if (idCreador === null) {
      throw new Error('El proyecto no tiene un líder válido.');
    }

    const lider = usuarios.find(
      u => this.entero(u['id_usuario']) === idCreador
    );

    const solicitante = usuarios.find(
      u => this.entero(u['id_usuario']) === idUsuario
    );

    const proyectoRol = proyectoRoles.find(
      r =>
        this.entero(r['id_proyecto_rol']) === idProyectoRol &&
        this.entero(r['id_proyecto']) === idProyecto
    );

    const idRol = this.entero(proyectoRol?.['id_rol']);

    const rol = roles.find(
      r => idRol !== null && this.entero(r['id_rol']) === idRol
    );

    return {
      robleId,
      idSolicitud,
      idProyecto,
      idCreador,
      idUsuario,
      idProyectoRol,
      idRol,

      nombreProyecto:
        this.texto(proyecto['nombre']) || 'Proyecto no disponible',

      nombreLider:
        this.texto(lider?.['nombre_usuario']) || 'Líder no disponible',

      nombreSolicitante:
        this.texto(solicitante?.['nombre_usuario']) || 'Usuario no disponible',

      nombreRol:
        this.texto(rol?.['nombre_rol']) || 'Rol no disponible',

      comentario: this.texto(registro['comentario']),
      estado: this.estado(registro['estado']),
      fechaEnviada: this.texto(registro['fecha_enviada']),
      fechaRespuesta: this.texto(registro['fecha_respuesta']) || null,
    };
  }

  // Consultar solicitudes enviadas.

  async obtenerSolicitudesEnviadas(
    idUsuario: number
  ): Promise<Solicitud[]> {

    return (await this.obtenerSolicitudes(idUsuario)).enviadas;
  }

  // Consultar solicitudes recibidas.

  async obtenerSolicitudesRecibidas(
    idUsuario: number
  ): Promise<Solicitud[]> {

    return (await this.obtenerSolicitudes(idUsuario)).recibidas;
  }

  // Consultar todas las solicitudes del usuario.

  async obtenerSolicitudes(
    idUsuario: number
  ): Promise<ListadoSolicitudes> {

    const [registrosEnviados, proyectosPropios] = await Promise.all([
      this.roble.read('solicitudes', { id_usuario: idUsuario }),
      this.roble.read('proyecto', { id_creador: idUsuario }),
    ]);

    const idsPropios = this.obtenerIds(
      proyectosPropios,
      'id_proyecto'
    );

    const registrosRecibidos = await this.consultarPorIds(
      'solicitudes',
      'id_proyecto',
      idsPropios
    );

    const registros = [
      ...registrosEnviados,
      ...registrosRecibidos,
    ];

    if (registros.length === 0) {
      return { enviadas: [], recibidas: [] };
    }

    const idsProyectosFaltantes = this.obtenerIds(
      registros,
      'id_proyecto'
    ).filter(id => !idsPropios.includes(id));

    const proyectos = [
      ...proyectosPropios,
      ...await this.consultarPorIds(
        'proyecto',
        'id_proyecto',
        idsProyectosFaltantes
      ),
    ];

    const idsUsuarios = [
      ...new Set([
        ...this.obtenerIds(registros, 'id_usuario'),
        ...this.obtenerIds(proyectos, 'id_creador'),
      ]),
    ];

    const idsProyectoRoles = this.obtenerIds(
      registros,
      'id_proyecto_rol'
    );

    const [usuarios, proyectoRoles, roles] = await Promise.all([
      this.consultarPorIds('usuario', 'id_usuario', idsUsuarios),

      this.consultarPorIds(
        'proyecto_roles',
        'id_proyecto_rol',
        idsProyectoRoles
      ),

      this.roble.read('rol'),
    ]);

    const mapear = (registro: RegistroRoble) =>
      this.mapearSolicitud(
        registro,
        proyectos,
        usuarios,
        proyectoRoles,
        roles
      );

    const ordenar = (a: Solicitud, b: Solicitud) =>
      b.fechaEnviada.localeCompare(a.fechaEnviada);

    return {
      enviadas: registrosEnviados.map(mapear).sort(ordenar),
      recibidas: registrosRecibidos.map(mapear).sort(ordenar),
    };
  }

  // Generar identificador del integrante.

  private async obtenerSiguienteIdIntegrante(): Promise<number> {

    const integrantes = await this.roble.read('integrantes');

    let mayorId = 0;

    for (const integrante of integrantes) {
      const id = this.entero(integrante['id_usuario_integrante']);

      if (id === null) {
        throw new Error('Existe un identificador de integrante inválido.');
      }

      mayorId = Math.max(mayorId, id);
    }

    const siguienteId = mayorId + 1;

    if (!Number.isSafeInteger(siguienteId)) {
      throw new Error('No se pudo generar un identificador válido.');
    }

    return siguienteId;
  }

  // Aceptar o rechazar una solicitud.

  async responderSolicitud(
    robleId: string,
    idUsuario: number,
    decision: DecisionSolicitud
  ): Promise<void> {

    // Verificar sesión.

    const idAutenticador = this.roble.currentUserId();

    if (!idAutenticador) {
      throw new Error('Debes iniciar sesión.');
    }

    const usuarios = await this.roble.read('usuario', {
      id_autenticador: idAutenticador,
    });

    if (
      usuarios.length !== 1 ||
      this.entero(usuarios[0]['id_usuario']) !== idUsuario
    ) {
      throw new Error('El usuario no corresponde a la sesión activa.');
    }

    // Consultar solicitud.

    const solicitud = await this.roble.getById(
      'solicitudes',
      robleId
    );

    if (!solicitud) {
      throw new Error('No se encontró la solicitud.');
    }

    if (this.estado(solicitud['estado']) !== 'pendiente') {
      throw new Error('Esta solicitud ya fue respondida.');
    }

    const idProyecto = this.entero(solicitud['id_proyecto']);

    if (idProyecto === null) {
      throw new Error('La solicitud no tiene un proyecto válido.');
    }

    // Verificar que el usuario sea el líder.

    const proyectos = await this.roble.read('proyecto', {
      id_proyecto: idProyecto,
    });

    if (
      proyectos.length !== 1 ||
      this.entero(proyectos[0]['id_creador']) !== idUsuario
    ) {
      throw new Error('Solo el líder puede responder esta solicitud.');
    }

    // Rechazar solicitud.

    if (decision === 'rechazado') {

      await this.roble.update('solicitudes', robleId, {
        estado: 'rechazado',
        fecha_respuesta: new Date().toISOString(),
      });

      return;
    }

    // Aceptar solicitud.

    if (decision !== 'aceptado') {
      throw new Error('Decisión no válida.');
    }

    const idSolicitante = this.entero(solicitud['id_usuario']);
    const idProyectoRol = this.entero(solicitud['id_proyecto_rol']);

    if (
      idSolicitante === null ||
      idProyectoRol === null ||
      idSolicitante === idUsuario
    ) {
      throw new Error('La solicitud contiene datos inválidos.');
    }

    // Consultar rol del proyecto.

    const proyectoRoles = await this.roble.read('proyecto_roles', {
      id_proyecto_rol: idProyectoRol,
      id_proyecto: idProyecto,
    });

    if (proyectoRoles.length !== 1) {
      throw new Error('No se encontró el rol asociado al proyecto.');
    }

    const proyectoRol = proyectoRoles[0];

    const idRol = this.entero(proyectoRol['id_rol']);
    const cantidadMaxima = this.entero(proyectoRol['cantidad']);

    if (
      idRol === null ||
      cantidadMaxima === null ||
      cantidadMaxima < 0
    ) {
      throw new Error('El rol contiene datos inválidos.');
    }

    // Consultar integrantes actuales del proyecto.

    const integrantes = await this.roble.read('integrantes', {
      id_proyecto: idProyecto,
    });

    // Verificar que el solicitante no sea integrante.

    const integranteExistente = integrantes.some(
      integrante =>
        this.entero(integrante['id_usuario']) === idSolicitante
    );

    if (integranteExistente) {
      throw new Error('Este usuario ya pertenece al proyecto.');
    }

    // Calcular cupos disponibles, igual que en Flutter.

    const integrantesConEseRol = integrantes.filter(
      integrante =>
        this.entero(integrante['id_rol']) === idRol
    ).length;

    const cuposDisponibles =
      cantidadMaxima - integrantesConEseRol;

    if (cuposDisponibles <= 0) {
      throw new Error('El cupo para este rol ya está completo.');
    }

    // Registrar integrante y actualizar solicitud.

    let integranteCreadoId: string | null = null;
    let etapa = 'Generar identificador';

    try {

      const idIntegrante =
        await this.obtenerSiguienteIdIntegrante();

      etapa = 'Crear integrante';

      const integrante = await this.roble.create('integrantes', {
        id_usuario_integrante: idIntegrante,
        id_proyecto: idProyecto,
        id_usuario: idSolicitante,
        id_rol: idRol,
      });

      integranteCreadoId = this.texto(integrante['_id']);

      if (!integranteCreadoId) {
        throw new Error('No se pudo confirmar la creación del integrante.');
      }

      etapa = 'Actualizar solicitud';

      await this.roble.update('solicitudes', robleId, {
        estado: 'aceptado',
        fecha_respuesta: new Date().toISOString(),
      });

      console.log('Solicitud aceptada correctamente.');

    } catch (error) {

      console.error(`Error en ${etapa}:`, error);

      // Intentar revertir la inserción si falla la respuesta.

      if (integranteCreadoId) {

        try {

          const solicitudActual = await this.roble.getById(
            'solicitudes',
            robleId
          );

          if (solicitudActual?.['estado'] === 'aceptado') {
            return;
          }

          if (solicitudActual?.['estado'] !== 'pendiente') {
            throw new Error('Estado de solicitud inesperado.');
          }

          await this.roble.delete(
            'integrantes',
            integranteCreadoId
          );

        } catch (errorReversion) {

          console.error('Error de reversión:', errorReversion);

          throw new Error(
            'No se pudo confirmar o revertir la aceptación. Revisa Roble.'
          );
        }
      }

      const mensaje =
        error instanceof Error ? error.message : String(error);

      throw new Error(
        `Error en ${etapa}: ${mensaje}. Verifica Roble antes de reintentar.`
      );
    }
  }
}