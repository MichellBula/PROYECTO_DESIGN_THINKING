import type { MiProyecto } from '../../domain/entities/MiProyecto';

import type { MisProyectosRepository } from '../../domain/repositories/MisProyectosRepository';

import type { MisProyectosRemoteDataSource } from '../datasources/MisProyectosRemoteDataSource';

export class MisProyectosRepositoryImpl
  implements MisProyectosRepository {

  constructor(
    private readonly datasource: MisProyectosRemoteDataSource
  ) {}

  obtenerMisProyectos(): Promise<MiProyecto[]> {
    return this.datasource.obtenerMisProyectos();
  }

  obtenerProyecto(
    idProyecto: number
  ): Promise<MiProyecto> {
    return this.datasource.obtenerProyecto(idProyecto);
  }
}