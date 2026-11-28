import type {
    UsuarioStatsRepository,
} from '../repositories/UsuarioStatsRepository';

export class UsuarioStatsService {

  constructor(
    private readonly repository:
      UsuarioStatsRepository
  ) {}

  // Actualizar las estadísticas de un usuario.
  async sincronizarUsuario(
    idUsuario: number
  ): Promise<void> {

    const proyectosCreados =
      await this.repository
        .obtenerProyectosCreados(idUsuario);

    const integrantes =
      await this.repository
        .obtenerIntegrantesPorUsuario(idUsuario);

    const idsProyectos = new Set<number>();

    // Agregar proyectos creados por el usuario.
    for (const proyecto of proyectosCreados) {

      if (proyecto.idProyecto !== null) {
        idsProyectos.add(proyecto.idProyecto);
      }
    }

    // Agregar proyectos donde participa.
    for (const integrante of integrantes) {

      if (integrante.idProyecto !== null) {
        idsProyectos.add(integrante.idProyecto);
      }
    }

    // Obtener todos los proyectos.
    const todosLosProyectos =
      await this.repository
        .obtenerTodosLosProyectos();

    const calificaciones: number[] = [];

    // Obtener las calificaciones correspondientes.
    for (const proyecto of todosLosProyectos) {

      if (
        proyecto.idProyecto === null ||
        !idsProyectos.has(proyecto.idProyecto)
      ) {
        continue;
      }

      if (proyecto.calificacion !== null) {
        calificaciones.push(proyecto.calificacion);
      }
    }

    // Calcular número de proyectos.
    const numeroProyectos: number | null =
      idsProyectos.size === 0
        ? null
        : idsProyectos.size;

    // Calcular calificación promedio.
    let calificacionUsuario: number | null = null;

    if (calificaciones.length > 0) {

      const suma = calificaciones.reduce(
        (total, actual) => total + actual,
        0
      );

      const promedio =
        suma / calificaciones.length;

      calificacionUsuario =
        Number(promedio.toFixed(2));
    }

    // Buscar usuario.
    const usuarios =
      await this.repository
        .obtenerUsuariosPorId(idUsuario);

    if (usuarios.length === 0) {
      throw new Error(
        `No se encontró el usuario con id_usuario=${idUsuario}.`
      );
    }

    const usuario = usuarios[0];

    if (usuario.robleId.length === 0) {
      throw new Error(
        `El usuario ${idUsuario} no tiene un _id válido de Roble.`
      );
    }

    // Actualizar estadísticas.
    await this.repository.actualizarEstadisticas(
      usuario.robleId,
      {
        numeroProyectos,
        calificacionUsuario,
      }
    );
  }

  // Actualizar los usuarios de un proyecto.
  async sincronizarPorProyecto(
    idProyecto: number
  ): Promise<void> {

    const proyectos =
      await this.repository
        .obtenerProyectosPorId(idProyecto);

    if (proyectos.length === 0) {
      throw new Error(
        `No se encontró el proyecto con id_proyecto=${idProyecto}.`
      );
    }

    const proyecto = proyectos[0];

    const idsUsuarios = new Set<number>();

    // Agregar al creador.
    if (proyecto.idCreador !== null) {
      idsUsuarios.add(proyecto.idCreador);
    }

    // Obtener integrantes.
    const integrantes =
      await this.repository
        .obtenerIntegrantesPorProyecto(idProyecto);

    for (const integrante of integrantes) {

      if (integrante.idUsuario !== null) {
        idsUsuarios.add(integrante.idUsuario);
      }
    }

    // Sincronizar estadísticas de cada usuario.
    for (const idUsuario of idsUsuarios) {
      await this.sincronizarUsuario(idUsuario);
    }
  }
}