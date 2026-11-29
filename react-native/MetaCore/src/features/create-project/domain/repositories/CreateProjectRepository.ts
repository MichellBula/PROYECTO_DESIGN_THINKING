import type {
  CreateProjectInput,
  CreateProjectResult,
} from '../entities/CreateProjectInput';

/**
 * Define las operaciones disponibles
 * para crear proyectos.
 */
export interface CreateProjectRepository {

  /**
   * Guarda un proyecto asociado
   * al usuario autenticado.
   */
  createProject(
    input: CreateProjectInput,
    idUsuario: number
  ): Promise<CreateProjectResult>;

}