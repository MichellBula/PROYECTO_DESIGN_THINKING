import type {
    CrearEventoInput,
    Evento,
    ListadoEventos,
} from '../../domain/entities/Evento';

import type {
    EventoRepository,
} from '../../domain/repositories/EventoRepository';

import type {
    EventoRemoteDataSource,
} from '../datasources/EventoRemoteDataSource';

export class EventoRepositoryImpl
  implements EventoRepository {

  constructor(
    private readonly datasource: EventoRemoteDataSource
  ) {}

  crearEvento(
    datos: CrearEventoInput
  ): Promise<Evento> {

    return this.datasource.crearEvento(datos);
  }

  obtenerEventosPorProyecto(
    idProyecto: number
  ): Promise<ListadoEventos> {

    return this.datasource.obtenerEventosPorProyecto(
      idProyecto
    );
  }

  obtenerEventoPorId(
    idEvento: number
  ): Promise<Evento | null> {

    return this.datasource.obtenerEventoPorId(
      idEvento
    );
  }
}