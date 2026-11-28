import type { DemoProject } from '../entities/DemoProject';

export interface ProjectRepository {
  readLocalProjects(): Promise<DemoProject[]>;

  writeLocalProjects(
    projects: DemoProject[]
  ): Promise<void>;
}