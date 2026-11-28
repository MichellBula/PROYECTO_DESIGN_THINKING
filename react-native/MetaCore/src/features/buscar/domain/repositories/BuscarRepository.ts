import type { ProjectInfo } from '../entities/ProjectInfo';

export interface BuscarRepository {
  getProjects(): Promise<ProjectInfo[]>;
}