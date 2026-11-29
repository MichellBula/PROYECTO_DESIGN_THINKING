import type {
  CrearEtapaInput,
  Etapa,
} from '../../domain/entities/Etapa';

import type {
  EtapaRepository,
} from '../../domain/repositories/EtapaRepository';

import type {
  EtapaRemoteDataSource,
} from '../datasources/EtapaRemoteDataSource';

export class EtapaRepositoryImpl
  implements EtapaRepository {

  constructor(
    private readonly datasource:
      EtapaRemoteDataSource
  ) {}

  crearEtapa(
    datos: CrearEtapaInput
  ): Promise<Etapa> {

    return this.datasource.crearEtapa(
      datos
    );
  }

  obtenerEtapasPorProyecto(
    idProyecto: number
  ): Promise<Etapa[]> {

    return this.datasource.obtenerEtapasPorProyecto(
      idProyecto
    );
  }

  obtenerEtapaPorId(
    idEtapa: number
  ): Promise<Etapa | null> {

    return this.datasource.obtenerEtapaPorId(
      idEtapa
    );
  }

  puedeCrearEtapa(
    idProyecto: number
  ): Promise<boolean> {

    return this.datasource.puedeCrearEtapa(
      idProyecto
    );
  }
}