import type { RobleApiClient } from 'roble-client';

import type {
  ConvocatoriaReader,
  ProjectRolesReader,
  ProjectSkillsReader,
  UsuarioReader,
  RegistroRoble,
} from '../../domain/repositories/BuscarPorts';

/**
 * Consultas auxiliares de Buscar a la base de datos Roble.
 */
export class BuscarRobleReaders
  implements
    ConvocatoriaReader,
    ProjectRolesReader,
    ProjectSkillsReader,
    UsuarioReader
{
  constructor(private readonly roble: RobleApiClient) {}

  // Obtener la convocatoria de un proyecto
  async getConvocatoriaByProject(
    idProyecto: number
  ): Promise<RegistroRoble | null> {
    const registros = await this.roble.read('convocatoria', {
      id_proyecto: idProyecto,
    });

    return registros[0] ?? null;
  }

  // Obtener los roles y sus cantidades
  async getRolesByProject(
    idProyecto: number
  ): Promise<RegistroRoble[]> {
    return await this.roble.read('proyecto_roles', {
      id_proyecto: idProyecto,
    });
  }

  // Obtener las habilidades requeridas
  async getSkillsByProject(
    idProyecto: number
  ): Promise<RegistroRoble[]> {
    return await this.roble.read('proyecto_habilidades', {
      id_proyecto: idProyecto,
    });
  }

  // Obtener el nombre del usuario que creó el proyecto
  async obtenerUsuarioPorId(
    idUsuario: number
  ): Promise<{ nombreUsuario: string } | null> {
    const registros = await this.roble.read('usuario', {
      id_usuario: idUsuario,
    });

    const usuario = registros[0];

    if (!usuario) {
      return null;
    }

    return {
      nombreUsuario: String(
        usuario.nombre_usuario ?? 'Usuario'
      ),
    };
  }
}