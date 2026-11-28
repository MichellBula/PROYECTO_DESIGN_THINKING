import type { DemoProject } from '../../domain/entities/DemoProject';

import type { ProjectRepository } from '../../domain/repositories/ProjectRepository';

import type { ProjectLocalDataSource } from '../datasources/ProjectLocalDataSource';

export class ProjectRepositoryImpl
  implements ProjectRepository {

  constructor(
    private readonly datasource: ProjectLocalDataSource
  ) {}

  readLocalProjects(): Promise<DemoProject[]> {
    return this.datasource.readLocalProjects();
  }

  writeLocalProjects(
    projects: DemoProject[]
  ): Promise<void> {
    return this.datasource.writeLocalProjects(projects);
  }
}