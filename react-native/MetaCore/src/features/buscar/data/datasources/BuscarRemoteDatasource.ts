import type { RobleApiClient } from 'roble-client';

import type { ProjectInfo } from '../../domain/entities/ProjectInfo';

import type {
  ConvocatoriaReader,
  ProjectRolesReader,
  ProjectSkillsReader,
  RegistroRoble,
  UsuarioReader,
} from '../../domain/repositories/BuscarPorts';

// Convertir valores de Roble a números enteros.
function toInt(value: unknown): number | null {
  if (value === null || value === undefined) {
    return null;
  }

  const number = Number(value);

  return Number.isSafeInteger(number) ? number : null;
}

// Convertir valores de Roble a texto.
function toText(value: unknown, fallback = ''): string {
  if (value === null || value === undefined) {
    return fallback;
  }

  return String(value);
}

// Formatear fechas como DD/MM/YYYY.
function formatDate(date: Date): string {
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');

  return `${day}/${month}/${date.getFullYear()}`;
}

// Manejar fechas completas y fechas sin hora.
function formatClosingDate(value: unknown): string {
  const rawDate = toText(value).trim();

  if (!rawDate) {
    return '';
  }

  // Una fecha YYYY-MM-DD no debe cambiar de día por la zona horaria.
  if (/^\d{4}-\d{2}-\d{2}$/.test(rawDate)) {
    const [year, month, day] = rawDate.split('-').map(Number);

    const date = new Date(year, month - 1, day);

    const valid =
      date.getFullYear() === year &&
      date.getMonth() === month - 1 &&
      date.getDate() === day;

    return valid ? formatDate(date) : '';
  }

  // Para fechas con hora, respetar la conversión a hora local.
  const date = new Date(rawDate);

  return Number.isNaN(date.getTime())
    ? ''
    : formatDate(date);
}

export class BuscarRemoteDatasource {
  constructor(
    private readonly roble: RobleApiClient,
    private readonly convocatoriaDatasource: ConvocatoriaReader,
    private readonly rolesDatasource: ProjectRolesReader,
    private readonly skillsDatasource: ProjectSkillsReader,
    private readonly usuarioDatasource: UsuarioReader
  ) {}

  // Obtener y preparar los proyectos registrados en Roble.
  async getProjects(): Promise<ProjectInfo[]> {
    console.log('[BUSCAR] Consultando proyectos de Roble...');

    // Consultar proyectos y catálogos.
    const [
      proyectos,
      categorias,
      rolesCatalogo,
      habilidadesCatalogo,
    ] = await Promise.all([
      this.roble.read('proyecto') as Promise<RegistroRoble[]>,
      this.roble.read('categoria') as Promise<RegistroRoble[]>,
      this.roble.read('rol') as Promise<RegistroRoble[]>,
      this.roble.read('habilidad') as Promise<RegistroRoble[]>,
    ]);

    // Relacionar categorías con sus identificadores.
    const categoriasPorId = new Map<number, string>();

    for (const categoria of categorias) {
      const id = toInt(categoria['id_categoria']);
      const nombre = toText(categoria['nombre_categoria']).trim();

      if (id !== null && nombre) {
        categoriasPorId.set(id, nombre);
      }
    }

    // Relacionar roles con sus identificadores.
    const rolesPorId = new Map<number, string>();

    for (const rol of rolesCatalogo) {
      const id = toInt(rol['id_rol']);
      const nombre = toText(rol['nombre_rol']).trim();

      if (id !== null && nombre) {
        rolesPorId.set(id, nombre);
      }
    }

    // Relacionar habilidades con sus identificadores.
    const habilidadesPorId = new Map<number, string>();

    for (const habilidad of habilidadesCatalogo) {
      const id = toInt(habilidad['id_habilidad']);
      const nombre = toText(habilidad['nombre_habilidad']).trim();

      if (id !== null && nombre) {
        habilidadesPorId.set(id, nombre);
      }
    }

    const resultado: ProjectInfo[] = [];

    // Procesar cada proyecto.
    for (const proyecto of proyectos) {
      try {
        const idProyecto = toInt(proyecto['id_proyecto']);
        const idCreador = toInt(proyecto['id_creador']);
        const idCategoria = toInt(proyecto['id_categoria']);

        if (idProyecto === null) {
          console.warn('[BUSCAR] Proyecto sin ID válido.');
          continue;
        }

        // Consultar información relacionada con el proyecto.
        const [
          usuario,
          convocatoria,
          relacionesRoles,
          relacionesHabilidades,
        ] = await Promise.all([
          idCreador !== null
            ? this.usuarioDatasource.obtenerUsuarioPorId(idCreador)
            : Promise.resolve(null),

          this.convocatoriaDatasource.getConvocatoriaByProject(
            idProyecto
          ),

          this.rolesDatasource.getRolesByProject(
            idProyecto
          ),

          this.skillsDatasource.getSkillsByProject(
            idProyecto
          ),
        ]);

        // LÍDER
        let leader = usuario?.nombreUsuario?.trim() || 'Usuario';

        if (!leader.startsWith('@')) {
          leader = `@${leader}`;
        }

        // CATEGORÍA
        const area = idCategoria !== null
          ? categoriasPorId.get(idCategoria) ?? 'Sin categoría'
          : 'Sin categoría';

        // FECHA DE CIERRE
        const closingDate = convocatoria
          ? formatClosingDate(convocatoria['fecha_final'])
          : '';

        // ROLES Y VACANTES
        const projectRoles: string[] = [];

        let vacancies = 0;

        for (const relacion of relacionesRoles) {
          const idRol = toInt(relacion['id_rol']);
          const cantidad = Math.max(
            0,
            toInt(relacion['cantidad']) ?? 0
          );

          vacancies += cantidad;

          if (idRol === null) {
            continue;
          }

          const nombreRol = rolesPorId.get(idRol);

          if (nombreRol) {
            projectRoles.push(`${nombreRol} (${cantidad})`);
          }
        }

        // HABILIDADES
        const habilidades = new Set<string>();

        for (const relacion of relacionesHabilidades) {
          const idHabilidad = toInt(relacion['id_habilidad']);

          if (idHabilidad === null) {
            continue;
          }

          const nombreHabilidad = habilidadesPorId.get(idHabilidad);

          if (nombreHabilidad) {
            habilidades.add(nombreHabilidad);
          }
        }

        // REQUISITOS
        const requisitos = toText(proyecto['requisitos'])
          .split(/[,;\n]/)
          .map(item => item.trim())
          .filter(item => item.length > 0);

        // CREAR EL OBJETO QUE RECIBE LA INTERFAZ
        resultado.push({
          idProyecto,

          leader,

          name:
            toText(proyecto['nombre']).trim() ||
            'Proyecto sin nombre',

          members: toText(proyecto['num_integrantes'], '0'),

          vacancies: String(vacancies),

          closingDate,

          area,

          description: toText(proyecto['descripcion']),

          requirements: requisitos,

          roles: projectRoles,

          keywords: Array.from(habilidades).join(', '),
        });
      } catch (error) {
        console.error(
          '[BUSCAR] Error procesando proyecto:',
          error
        );
      }
    }

    console.log(
      '[BUSCAR] Proyectos preparados:',
      resultado.length
    );

    return resultado;
  }
}