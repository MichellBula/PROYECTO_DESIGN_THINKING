import type {
    CrearEventoInput,
    Evento,
    ListadoEventos,
} from '../entities/Evento';

export interface EventoRepository {
  crearEvento(datos: CrearEventoInput): Promise<Evento>;

  obtenerEventosPorProyecto(
    idProyecto: number
  ): Promise<ListadoEventos>;

  obtenerEventoPorId(
    idEvento: number
  ): Promise<Evento | null>;
}