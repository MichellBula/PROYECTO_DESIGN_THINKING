import type {
    CrearEtapaInput,
    Etapa,
} from '../entities/Etapa';

export interface EtapaRepository {
  crearEtapa(
    datos: CrearEtapaInput
  ): Promise<Etapa>;

  obtenerEtapasPorProyecto(
    idProyecto: number
  ): Promise<Etapa[]>;

  obtenerEtapaPorId(
    idEtapa: number
  ): Promise<Etapa | null>;

  puedeCrearEtapa(
    idProyecto: number
  ): Promise<boolean>;
}