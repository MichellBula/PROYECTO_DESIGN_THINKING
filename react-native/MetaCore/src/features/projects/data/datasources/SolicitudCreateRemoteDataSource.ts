import type { RobleApiClient } from 'roble-client';

import type {
  CrearSolicitudInput,
} from '../../domain/entities/Solicitud';

export interface RolPostulacion {
  idProyectoRol: number;
  nombre: string;
  cantidad: number;
}

/**
 * Gestiona la creación de solicitudes en Roble.
 */
export class SolicitudCreateRemoteDataSource {
  constructor(
    private readonly roble: RobleApiClient
  ) {}

  private toInt(value: unknown): number | null {
    if (value === null || value === undefined) {
      return null;
    }

    const number = Number(value);

    return Number.isSafeInteger(number) ? number : null;
  }

  // Comprueba que la fecha de cierre no haya pasado.
  private convocatoriaVigente(value: unknown): boolean {
    const raw = String(value ?? '').trim();

    if (!raw) return false;

    let date: Date;

    if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
      const [year, month, day] = raw.split('-').map(Number);

      date = new Date(year, month - 1, day, 23, 59, 59);

      if (
        date.getFullYear() !== year ||
        date.getMonth() !== month - 1 ||
        date.getDate() !== day
      ) {
        return false;
      }
    } else {
      const parsed = new Date(raw);

      if (Number.isNaN(parsed.getTime())) {
        return false;
      }

      date = new Date(
        parsed.getFullYear(),
        parsed.getMonth(),
        parsed.getDate(),
        23,
        59,
        59
      );
    }

    return date.getTime() >= Date.now();
  }

  // Obtener los roles disponibles para postularse.
  async obtenerRolesDisponibles(
    idProyecto: number
  ): Promise<RolPostulacion[]> {
    const [relaciones, catalogo, aceptadas] = await Promise.all([
      this.roble.read('proyecto_roles', {
        id_proyecto: idProyecto,
      }),
      this.roble.read('rol'),
      this.roble.read('solicitudes', {
        id_proyecto: idProyecto,
        estado: 'aceptado',
      }),
    ]);

    return relaciones.flatMap(relacion => {
      const idProyectoRol = this.toInt(
        relacion['id_proyecto_rol']
      );

      const idRol = this.toInt(relacion['id_rol']);
      const cantidad = this.toInt(relacion['cantidad']) ?? 0;

      if (idProyectoRol === null || idRol === null) {
        return [];
      }

      const rol = catalogo.find(
        item => this.toInt(item['id_rol']) === idRol
      );

      const ocupadas = aceptadas.filter(
        item =>
          this.toInt(item['id_proyecto_rol']) === idProyectoRol
      ).length;

      const disponibles = Math.max(0, cantidad - ocupadas);

      if (disponibles === 0) {
        return [];
      }

      return [{
        idProyectoRol,
        nombre: String(rol?.['nombre_rol'] ?? 'Rol'),
        cantidad: disponibles,
      }];
    });
  }

  // Registrar una solicitud nueva.
  async crearSolicitud(
    idUsuario: number,
    datos: CrearSolicitudInput
  ): Promise<void> {
    if (!this.roble.isLoggedIn) {
      throw new Error('Debes iniciar sesión para postularte.');
    }

    const comentario = datos.comentario.trim();

    if (comentario.length < 1 || comentario.length > 500) {
      throw new Error(
        'El motivo debe tener entre 1 y 500 caracteres.'
      );
    }

    if (
      !Number.isSafeInteger(idUsuario) ||
      !Number.isSafeInteger(datos.idProyecto) ||
      !Number.isSafeInteger(datos.idProyectoRol) ||
      idUsuario <= 0 ||
      datos.idProyecto <= 0 ||
      datos.idProyectoRol <= 0
    ) {
      throw new Error('Los identificadores no son válidos.');
    }

    // Verificar el usuario autenticado.
    const authUser = await this.roble.currentUser();

    const perfiles = await this.roble.read('usuario', {
      id_autenticador: authUser.userId,
    });

    const idAutenticado = this.toInt(
      perfiles[0]?.['id_usuario']
    );

    if (idAutenticado !== idUsuario) {
      throw new Error(
        'El usuario no coincide con la sesión actual.'
      );
    }

    // Consultar proyecto, rol, convocatoria y solicitudes previas.
    const [
      proyectos,
      relaciones,
      convocatorias,
      existentes,
    ] = await Promise.all([
      this.roble.read('proyecto', {
        id_proyecto: datos.idProyecto,
      }),

      this.roble.read('proyecto_roles', {
        id_proyecto_rol: datos.idProyectoRol,
      }),

      this.roble.read('convocatoria', {
        id_proyecto: datos.idProyecto,
      }),

      this.roble.read('solicitudes', {
        id_usuario: idUsuario,
        id_proyecto: datos.idProyecto,
      }),
    ]);

    const proyecto = proyectos[0];
    const relacion = relaciones[0];

    if (!proyecto) {
      throw new Error('El proyecto no existe.');
    }

    if (this.toInt(proyecto['id_creador']) === idUsuario) {
      throw new Error(
        'No puedes postularte a tu propio proyecto.'
      );
    }

    if (
      !relacion ||
      this.toInt(relacion['id_proyecto']) !== datos.idProyecto
    ) {
      throw new Error(
        'El rol seleccionado no pertenece al proyecto.'
      );
    }

    if (
      !convocatorias.some(item =>
        this.convocatoriaVigente(item['fecha_final'])
      )
    ) {
      throw new Error('La convocatoria está cerrada.');
    }

    if (existentes.length > 0) {
      throw new Error(
        'Ya enviaste una solicitud para este proyecto.'
      );
    }

    // Verificar que todavía existan cupos.
    const aceptadas = await this.roble.read('solicitudes', {
      id_proyecto_rol: datos.idProyectoRol,
      estado: 'aceptado',
    });

    const cantidad = this.toInt(relacion['cantidad']) ?? 0;

    if (cantidad <= aceptadas.length) {
      throw new Error('No hay vacantes para este rol.');
    }

    // Generar ID e intentar registrar la solicitud.
    for (let intento = 0; intento < 5; intento++) {
      const solicitudes = await this.roble.read('solicitudes');

      const mayorId = solicitudes.reduce(
        (maximo, solicitud) =>
          Math.max(
            maximo,
            this.toInt(solicitud['id_solicitud']) ?? 0
          ),
        0
      );

      const idSolicitud = mayorId + 1;

      try {
        await this.roble.create('solicitudes', {
          id_solicitud: idSolicitud,
          id_proyecto: datos.idProyecto,
          id_usuario: idUsuario,
          id_proyecto_rol: datos.idProyectoRol,
          comentario,
          estado: 'pendiente',
          fecha_enviada: new Date().toISOString(),
          fecha_respuesta: null,
        });

        return;
      } catch (error) {
        // Comprobar si la solicitud se guardó pese al error.
        const posteriores = await this.roble.read('solicitudes', {
          id_usuario: idUsuario,
          id_proyecto: datos.idProyecto,
        });

        const guardada = posteriores.some(
          item =>
            this.toInt(item['id_proyecto_rol']) ===
              datos.idProyectoRol &&
            String(item['comentario'] ?? '').trim() === comentario
        );

        if (guardada) {
          return;
        }

        const idOcupado = await this.roble.read('solicitudes', {
          id_solicitud: idSolicitud,
        });

        if (idOcupado.length === 0) {
          throw error;
        }
      }
    }

    throw new Error(
      'No fue posible registrar la solicitud.'
    );
  }
}