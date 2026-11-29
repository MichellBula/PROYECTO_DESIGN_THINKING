import type { Perfil } from '../../domain/entities/Perfil';

import type {
    PerfilRepository,
} from '../../domain/repositories/PerfilRepository';

import type {
    PerfilRemoteDataSource,
} from '../datasources/PerfilRemoteDataSource';

export class PerfilRepositoryImpl
  implements PerfilRepository {

  constructor(
    private readonly dataSource: PerfilRemoteDataSource
  ) {}

  obtenerPorAutenticador(
    idAutenticador: string
  ): Promise<Perfil | null> {

    return this.dataSource.obtenerPorAutenticador(
      idAutenticador
    );
  }
}