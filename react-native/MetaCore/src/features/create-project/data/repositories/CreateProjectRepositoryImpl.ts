import type {
  CreateProjectInput,
  CreateProjectResult,
} from '../../domain/entities/CreateProjectInput';

import type {
  CreateProjectRepository,
} from '../../domain/repositories/CreateProjectRepository';

import type {
  CreateProjectRemoteDataSource,
} from '../datasources/CreateProjectRemoteDataSource';

/**
 * Implementación del repositorio de creación de proyectos.
 * Utiliza el datasource para guardar información en Roble.
 */
export class CreateProjectRepositoryImpl
  implements CreateProjectRepository {

  constructor(
    private readonly dataSource: CreateProjectRemoteDataSource
  ) {}

  // Publicar un proyecto en Roble.
  async createProject(
    input: CreateProjectInput,
    idUsuario: number
  ): Promise<CreateProjectResult> {

    try {
      const projectId = await this.dataSource.createProject(
        input,
        idUsuario
      );

      return {
        ok: true,
        projectId,
      };

    } catch (error) {

      const message = error instanceof Error
        ? error.message
        : 'No fue posible publicar el proyecto.';

      return {
        ok: false,
        message,
      };
    }
  }
}