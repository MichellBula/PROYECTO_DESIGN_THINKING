import type { ProjectInfo } from '../../domain/entities/ProjectInfo';
import type { BuscarRepository } from '../../domain/repositories/BuscarRepository';
import type { BuscarRemoteDatasource } from '../datasources/BuscarRemoteDatasource';

export class BuscarRepositoryImpl implements BuscarRepository {
  constructor(
    private readonly datasource: BuscarRemoteDatasource
  ) {}

  getProjects(): Promise<ProjectInfo[]> {
    return this.datasource.getProjects();
  }
}