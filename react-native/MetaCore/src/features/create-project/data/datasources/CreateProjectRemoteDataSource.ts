import type { RobleApiClient } from 'roble-client';

import type {
  CreateProjectInput,
} from '../../domain/entities/CreateProjectInput';

type Registro = Record<string, unknown>;

// Normaliza los textos para comparar nombres.
function normalizar(valor: unknown): string {
  return String(valor ?? '')
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

// Convierte un valor de Roble en un ID numérico.
function obtenerNumero(valor: unknown): number | null {
  const numero = Number(valor);

  return Number.isSafeInteger(numero) && numero > 0
    ? numero
    : null;
}

/**
 * Gestiona la creación completa de proyectos en Roble.
 */
export class CreateProjectRemoteDataSource {
  constructor(
    private readonly roble: RobleApiClient
  ) {}

  // Busca el ID de una categoría, rol, habilidad o tipo.
  private buscarId(
    registros: Registro[],
    nombre: string,
    campoId: string,
    camposNombre: string[]
  ): number {
    const registro = registros.find(item =>
      camposNombre.some(
        campo => normalizar(item[campo]) === normalizar(nombre)
      )
    );

    const id = obtenerNumero(registro?.[campoId]);

    if (id === null) {
      throw new Error(
        `No se encontró "${nombre}" en los catálogos de Roble.`
      );
    }

    return id;
  }

  // Crea registros que necesitan un ID numérico propio.
  private async crearConId(
    tabla: string,
    campoId: string,
    datos: Record<string, unknown>
  ): Promise<number> {
    for (let intento = 0; intento < 5; intento++) {
      const registros = await this.roble.read(tabla);

      const mayorId = registros.reduce(
        (mayor, registro) =>
          Math.max(
            mayor,
            obtenerNumero(registro[campoId]) ?? 0
          ),
        0
      );

      const id = mayorId + 1;

      const payload = {
        [campoId]: id,
        ...datos,
      };

      try {
        await this.roble.create(tabla, payload);
        return id;
      } catch (error) {
        const existentes = await this.roble.read(tabla, {
          [campoId]: id,
        });

        // Puede haberse guardado aunque la respuesta haya fallado.
        const coincide = existentes.some(registro =>
          Object.entries(payload).every(
            ([campo, valor]) =>
              String(registro[campo]) === String(valor)
          )
        );

        if (coincide) return id;

        // Si el ID sigue libre, el problema no fue una colisión.
        if (existentes.length === 0) throw error;
      }
    }

    throw new Error(
      `No fue posible generar un ID disponible en ${tabla}.`
    );
  }

  // Crea una relación sin duplicarla.
  private async crearRelacion(
    tabla: string,
    campoId: string,
    datos: Record<string, unknown>,
    filtros: Record<string, unknown>
  ): Promise<void> {
    const existentes = await this.roble.read(
      tabla,
      filtros
    );

    if (existentes.length > 0) return;

    await this.crearConId(tabla, campoId, datos);
  }

  // Guarda las fechas de la convocatoria.
  private async crearConvocatoria(
    idProyecto: number,
    inicio: string,
    cierre: string
  ): Promise<void> {
    const existentes = await this.roble.read(
      'convocatoria',
      { id_proyecto: idProyecto }
    );

    if (existentes.length > 0) return;

    const fechaInicio = new Date(`${inicio}T00:00:00.000Z`);
    const fechaFinal = new Date(`${cierre}T23:59:59.000Z`);

    const fechaLimite = new Date(
      fechaFinal.getTime() - 2 * 24 * 60 * 60 * 1000
    );

    try {
      await this.roble.create('convocatoria', {
        id_proyecto: idProyecto,
        fecha_inicio: fechaInicio.toISOString(),
        fecha_final: fechaFinal.toISOString(),
        estado: true,
        fecha_limite_de_abandono: fechaLimite.toISOString(),
      });
    } catch (error) {
      const guardadas = await this.roble.read(
        'convocatoria',
        { id_proyecto: idProyecto }
      );

      if (guardadas.length === 0) throw error;
    }
  }

  /**
   * Guarda el proyecto, sus vacantes, habilidades,
   * convocatoria y líder.
   *
   * Devuelve el ID del proyecto creado.
   */
  async createProject(
    input: CreateProjectInput,
    idUsuario: number
  ): Promise<string> {
    if (!Number.isSafeInteger(idUsuario) || idUsuario <= 0) {
      throw new Error(
        'No se encontró un usuario autenticado válido.'
      );
    }

    if (!input.startDate || !input.closingDate) {
      throw new Error(
        'Selecciona las fechas de la convocatoria.'
      );
    }

    // Consultar los catálogos antes de guardar.
    const [
      categorias,
      tipos,
      roles,
      habilidades,
    ] = await Promise.all([
      this.roble.read('categoria'),
      this.roble.read('tipo_proyecto'),
      this.roble.read('rol'),
      this.roble.read('habilidad'),
    ]);

    const idCategoria = this.buscarId(
      categorias,
      input.category,
      'id_categoria',
      ['nombre_categoria', 'categoria', 'nombre']
    );

    const idTipoProyecto = this.buscarId(
      tipos,
      input.projectType,
      'id_tipo_proyecto',
      ['nombre_tipo_proyecto', 'tipo_proyecto', 'nombre']
    );

    // Relacionar los roles seleccionados con sus IDs.
    const rolesSeleccionados = Object.entries(
      input.roleQuantities
    ).map(([nombre, cantidad]) => ({
      idRol: this.buscarId(
        roles,
        nombre,
        'id_rol',
        ['nombre_rol', 'rol', 'nombre']
      ),
      cantidad,
    }));

    // Relacionar las habilidades con sus IDs.
    const habilidadesSeleccionadas = input.skills.map(
      nombre =>
        this.buscarId(
          habilidades,
          nombre,
          'id_habilidad',
          ['nombre_habilidad', 'habilidad', 'nombre']
        )
    );

    // Encontrar el rol del líder en el catálogo.
    const rolLider = roles.find(registro =>
      ['lider', 'lider de proyecto'].includes(
        normalizar(
          registro.nombre_rol ??
          registro.rol ??
          registro.nombre
        )
      )
    );

    const idRolLider = obtenerNumero(rolLider?.id_rol);

    if (idRolLider === null) {
      throw new Error(
        'No se encontró el rol Líder en Roble.'
      );
    }

    const totalIntegrantes = rolesSeleccionados.reduce(
      (total, rol) => total + rol.cantidad,
      0
    );

    let idProyecto: number | null = null;

    try {
      // 1. Crear el proyecto principal.
      idProyecto = await this.crearConId(
        'proyecto',
        'id_proyecto',
        {
          nombre: input.name.trim(),
          descripcion: input.description.trim(),
          id_creador: idUsuario,
          id_categoria: idCategoria,
          id_tipo_proyecto: idTipoProyecto,
          objetivo: input.objective.trim(),
          requisitos: input.requirements.trim(),
          num_integrantes: totalIntegrantes,
          docente_asesor: input.wantsAdvisor,
          estado: 'activo',
        }
      );

      // 2. Guardar roles y cantidades.
      for (const rol of rolesSeleccionados) {
        await this.crearRelacion(
          'proyecto_roles',
          'id_proyecto_rol',
          {
            id_proyecto: idProyecto,
            id_rol: rol.idRol,
            cantidad: rol.cantidad,
          },
          {
            id_proyecto: idProyecto,
            id_rol: rol.idRol,
          }
        );
      }

      // 3. Guardar habilidades.
      for (const idHabilidad of habilidadesSeleccionadas) {
        await this.crearRelacion(
          'proyecto_habilidades',
          'id_proyecto_habilidad',
          {
            id_proyecto: idProyecto,
            id_habilidad: idHabilidad,
          },
          {
            id_proyecto: idProyecto,
            id_habilidad: idHabilidad,
          }
        );
      }

      // 4. Crear la convocatoria.
      await this.crearConvocatoria(
        idProyecto,
        input.startDate,
        input.closingDate
      );

      // 5. Registrar al creador como líder.
      await this.crearRelacion(
        'integrantes',
        'id_usuario_integrante',
        {
          id_usuario: idUsuario,
          id_proyecto: idProyecto,
          id_rol: idRolLider,
        },
        {
          id_usuario: idUsuario,
          id_proyecto: idProyecto,
        }
      );

      return String(idProyecto);
    } catch (error) {
      const mensaje =
        error instanceof Error
          ? error.message
          : 'Error desconocido al publicar.';

      if (idProyecto !== null) {
        throw new Error(
          `El proyecto #${idProyecto} se creó, pero no se ` +
          `completaron todas sus relaciones. ${mensaje} ` +
          'Revisa Roble antes de intentar publicarlo nuevamente.'
        );
      }

      throw new Error(mensaje);
    }
  }
}