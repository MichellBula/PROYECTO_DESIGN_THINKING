export interface Etapa {
  idEtapa: number;
  idProyecto: number;
  nombreEtapa: string;
  orden: number;
}

export interface CrearEtapaInput {
  idProyecto: number;
  nombreEtapa: string;
}

export interface EtapaConProgreso extends Etapa {
  progreso: number;
  cantidadAvances: number;
}