import type { RobleApiClient } from 'roble-client';

import type {
    EstadoSolicitud,
    ListadoSolicitudes,
    Solicitud,
} from '../../domain/entities/Solicitud';

type RegistroRoble = Record<string, unknown>;

export class SolicitudRemoteDataSource {

  constructor(
    private readonly roble: RobleApiClient
  ) {}

  // ======================================================
  // FUNCIONES AUXILIARES
  // ======================================================

  private texto(valor: unknown): string {
    return typeof valor === 'string'
      ? valor.trim()
      : '';
  }

  private entero(valor: unknown): number | null {
    if (valor === null || valor === undefined) {
      return null;
    }

    const texto = String(valor).trim();

    if (!/^\d+$/.test(texto)) {
      return null;
    }

    const numero = Number(texto);

    return Number.isSafeInteger(numero)
      ? numero
      : null;
  }

  private estado(
    valor: unknown
  ): EstadoSolicitud {

    const estado = this.texto(valor).toLowerCase();

    switch (estado) {
      case 'pendiente':
        return 'pendiente';

      case 'aceptado':
        return 'aceptado';

      case 'rechazado':
        return 'rechazado';

      default:
        throw new Error(
          `Estado de solicitud desconocido: ${estado}`
        );
    }
  }

  // ======================================================
  // TRANSFORMAR REGISTROS DE ROBLE
  // ======================================================

  private mapearSolicitud(
    registro: RegistroRoble,
    proyectos: RegistroRoble[],
    usuarios: RegistroRoble[],
    proyectoRoles: RegistroRoble[],
    roles: RegistroRoble[]
  ): Solicitud {

    const idSolicitud = this.entero(
      registro['id_solicitud']
    );

    const idProyecto = this.entero(
      registro['id_proyecto']
    );

    const idUsuario = this.entero(
      registro['id_usuario']
    );

    const idProyectoRol = this.entero(
      registro['id_proyecto_rol']
    );

    const robleId = this.texto(
      registro['_id']
    );

    if (
      idSolicitud === null ||
      idProyecto === null ||
      idUsuario === null ||
      idProyectoRol === null ||
      !robleId
    ) {
      throw new Error(
        'La solicitud contiene identificadores inválidos.'
      );
    }

    // Buscar el proyecto asociado.

    const proyecto = proyectos.find(
      item =>
        this.entero(item['id_proyecto']) === idProyecto
    );

    if (!proyecto) {
      throw new Error(
        `No se encontró el proyecto ${idProyecto}.`
      );
    }

    const idCreador = this.entero(
      proyecto['id_creador']
    );

    if (idCreador === null) {
      throw new Error(
        'El proyecto no tiene un creador válido.'
      );
    }

    // Buscar el líder del proyecto.

    const lider = usuarios.find(
      item =>
        this.entero(item['id_usuario']) === idCreador
    );

    // Buscar el usuario que envió la solicitud.

    const solicitante = usuarios.find(
      item =>
        this.entero(item['id_usuario']) === idUsuario
    );

    // Buscar el rol específico del proyecto.

    const proyectoRol = proyectoRoles.find(
      item =>
        this.entero(item['id_proyecto_rol']) ===
          idProyectoRol &&
        this.entero(item['id_proyecto']) ===
          idProyecto
    );

    const idRol = this.entero(
      proyectoRol?.['id_rol']
    );

    // Buscar el nombre del rol.

    const rol = roles.find(
      item =>
        idRol !== null &&
        this.entero(item['id_rol']) === idRol
    );

    return {
      robleId,

      idSolicitud,

      idProyecto,

      nombreProyecto:
        this.texto(proyecto['nombre']) ||
        'Proyecto sin nombre',

      idCreador,

      nombreLider:
        this.texto(lider?.['nombre_usuario']) ||
        'Líder no disponible',

      idUsuario,

      nombreSolicitante:
        this.texto(
          solicitante?.['nombre_usuario']
        ) || 'Usuario no disponible',

      idProyectoRol,

      idRol,

      nombreRol:
        this.texto(rol?.['nombre_rol']) ||
        'Rol no disponible',

      comentario: this.texto(
        registro['comentario']
      ),

      estado: this.estado(
        registro['estado']
      ),

      fechaEnviada: this.texto(
        registro['fecha_enviada']
      ),

      fechaRespuesta:
        this.texto(
          registro['fecha_respuesta']
        ) || null,
    };
  }

  // ======================================================
  // OBTENER SOLICITUDES ENVIADAS Y RECIBIDAS
  // ======================================================

  async obtenerSolicitudes(
    idUsuario: number
  ): Promise<ListadoSolicitudes> {

    // Consultar solicitudes enviadas por el usuario.

    const [
      enviadas,
      proyectosPropios,
    ] = await Promise.all([

      this.roble.read(
        'solicitudes',
        { id_usuario: idUsuario }
      ),

      this.roble.read(
        'proyecto',
        { id_creador: idUsuario }
      ),

    ]);

    // Identificar los proyectos propios.

    const idsProyectosPropios = new Set<number>();

    for (const proyecto of proyectosPropios) {

      const id = this.entero(
        proyecto['id_proyecto']
      );

      if (id !== null) {
        idsProyectosPropios.add(id);
      }
    }

    // Consultar solicitudes recibidas
    // en los proyectos del usuario.

    const solicitudesPorProyecto =
      await Promise.all(
        [...idsProyectosPropios].map(
          idProyecto =>
            this.roble.read(
              'solicitudes',
              { id_proyecto: idProyecto }
            )
        )
      );

    const recibidas =
      solicitudesPorProyecto.flat();

    // Si no existen solicitudes,
    // no realizar consultas adicionales.

    if (
      enviadas.length === 0 &&
      recibidas.length === 0
    ) {
      return {
        enviadas: [],
        recibidas: [],
      };
    }

    // Identificar proyectos necesarios.

    const idsProyectos = new Set<number>();

    for (const solicitud of [
      ...enviadas,
      ...recibidas,
    ]) {

      const id = this.entero(
        solicitud['id_proyecto']
      );

      if (id !== null) {
        idsProyectos.add(id);
      }
    }

    const proyectosPorId =
      new Map<number, RegistroRoble>();

    for (const proyecto of proyectosPropios) {

      const id = this.entero(
        proyecto['id_proyecto']
      );

      if (id !== null) {
        proyectosPorId.set(id, proyecto);
      }
    }

    // Consultar proyectos que todavía no tenemos.

    const idsPendientes = [...idsProyectos].filter(
      id => !proyectosPorId.has(id)
    );

    const proyectosPendientes =
      await Promise.all(
        idsPendientes.map(idProyecto =>
          this.roble.read(
            'proyecto',
            { id_proyecto: idProyecto }
          )
        )
      );

    for (const proyecto of proyectosPendientes.flat()) {

      const id = this.entero(
        proyecto['id_proyecto']
      );

      if (id !== null) {
        proyectosPorId.set(id, proyecto);
      }
    }

    const proyectos = [
      ...proyectosPorId.values(),
    ];

    // ==================================================
    // IDENTIFICAR USUARIOS Y ROLES NECESARIOS
    // ==================================================

    const idsUsuarios = new Set<number>();

    const idsProyectoRoles = new Set<number>();

    for (const solicitud of [
      ...enviadas,
      ...recibidas,
    ]) {

      const idSolicitante = this.entero(
        solicitud['id_usuario']
      );

      const idProyectoRol = this.entero(
        solicitud['id_proyecto_rol']
      );

      if (idSolicitante !== null) {
        idsUsuarios.add(idSolicitante);
      }

      if (idProyectoRol !== null) {
        idsProyectoRoles.add(idProyectoRol);
      }
    }

    for (const proyecto of proyectos) {

      const idCreador = this.entero(
        proyecto['id_creador']
      );

      if (idCreador !== null) {
        idsUsuarios.add(idCreador);
      }
    }

    // Consultar únicamente los usuarios
    // y roles de proyecto necesarios.

    const [
      registrosUsuarios,
      registrosProyectoRoles,
      roles,
    ] = await Promise.all([

      Promise.all(
        [...idsUsuarios].map(id =>
          this.roble.read(
            'usuario',
            { id_usuario: id }
          )
        )
      ),

      Promise.all(
        [...idsProyectoRoles].map(id =>
          this.roble.read(
            'proyecto_roles',
            { id_proyecto_rol: id }
          )
        )
      ),

      this.roble.read('rol'),

    ]);

    const usuarios = registrosUsuarios.flat();

    const proyectoRoles =
      registrosProyectoRoles.flat();

    // Transformar solicitudes enviadas.

    const solicitudesEnviadas = enviadas.map(
      registro =>
        this.mapearSolicitud(
          registro,
          proyectos,
          usuarios,
          proyectoRoles,
          roles
        )
    );

    // Transformar solicitudes recibidas.

    const solicitudesRecibidas = recibidas.map(
      registro =>
        this.mapearSolicitud(
          registro,
          proyectos,
          usuarios,
          proyectoRoles,
          roles
        )
    );

    // Ordenar de la más reciente a la más antigua.

    solicitudesEnviadas.sort(
      (a, b) =>
        b.fechaEnviada.localeCompare(
          a.fechaEnviada
        )
    );

    solicitudesRecibidas.sort(
      (a, b) =>
        b.fechaEnviada.localeCompare(
          a.fechaEnviada
        )
    );

    return {
      enviadas: solicitudesEnviadas,
      recibidas: solicitudesRecibidas,
    };
  }

  // ======================================================
  // OBTENER SOLICITUDES ENVIADAS
  // ======================================================

  async obtenerSolicitudesEnviadas(
    idUsuario: number
  ): Promise<Solicitud[]> {

    const resultado =
      await this.obtenerSolicitudes(idUsuario);

    return resultado.enviadas;
  }

  // ======================================================
  // OBTENER SOLICITUDES RECIBIDAS
  // ======================================================

  async obtenerSolicitudesRecibidas(
    idUsuario: number
  ): Promise<Solicitud[]> {

    const resultado =
      await this.obtenerSolicitudes(idUsuario);

    return resultado.recibidas;
  }
}