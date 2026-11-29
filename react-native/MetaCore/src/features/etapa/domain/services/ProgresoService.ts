import type {
    EtapaConProgreso,
} from '../entities/Etapa';

export const MAX_AVANCES_POR_ETAPA = 5;

export const PORCENTAJE_POR_AVANCE = 20;

export function calcularProgresoEtapa(
  cantidadAvances: number
): number {

  return Math.min(
    100,
    Math.max(
      0,
      cantidadAvances * PORCENTAJE_POR_AVANCE
    )
  );
}

export function calcularProgresoProyecto(
  etapas: EtapaConProgreso[]
): number {

  if (etapas.length === 0) {
    return 0;
  }

  const total = etapas.reduce(
    (acumulado, etapa) =>
      acumulado + etapa.progreso,
    0
  );

  return Math.round(
    total / etapas.length
  );
}

export function puedeRegistrarAvance(
  cantidadAvances: number
): boolean {

  return (
    cantidadAvances < MAX_AVANCES_POR_ETAPA
  );
}