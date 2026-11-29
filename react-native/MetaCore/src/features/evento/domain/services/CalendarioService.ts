import type { Evento } from '../entities/Evento';

export type VistaCalendario =
  'semanal' | 'mensual';

export interface DiaCalendario {
  fecha: Date;
  perteneceAlMes: boolean;
}

export const MESES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

export const DIAS_SEMANA = [
  'L', 'M', 'M', 'J', 'V', 'S', 'D',
];

export function inicioDelDia(fecha: Date): Date {
  return new Date(
    fecha.getFullYear(),
    fecha.getMonth(),
    fecha.getDate()
  );
}

export function sumarDias(
  fecha: Date,
  cantidad: number
): Date {

  return new Date(
    fecha.getFullYear(),
    fecha.getMonth(),
    fecha.getDate() + cantidad
  );
}

export function mismoDia(
  primera: Date,
  segunda: Date
): boolean {

  return (
    primera.getFullYear() === segunda.getFullYear() &&
    primera.getMonth() === segunda.getMonth() &&
    primera.getDate() === segunda.getDate()
  );
}

// Obtener el lunes de la semana.

export function inicioDeSemana(
  fecha: Date
): Date {

  const dia = fecha.getDay();

  const diferencia = (dia + 6) % 7;

  return sumarDias(fecha, -diferencia);
}

// Obtener los siete días de la semana.

export function obtenerDiasSemana(
  fecha: Date
): DiaCalendario[] {

  const lunes = inicioDeSemana(fecha);

  return Array.from(
    { length: 7 },
    (_, indice) => ({
      fecha: sumarDias(lunes, indice),
      perteneceAlMes: true,
    })
  );
}

// Obtener los días del calendario mensual.

export function obtenerDiasMes(
  fecha: Date
): DiaCalendario[] {

  const primerDia = new Date(
    fecha.getFullYear(),
    fecha.getMonth(),
    1
  );

  const ultimoDia = new Date(
    fecha.getFullYear(),
    fecha.getMonth() + 1,
    0
  );

  const inicio = inicioDeSemana(primerDia);

  const final = sumarDias(
    inicioDeSemana(ultimoDia),
    6
  );

  const dias: DiaCalendario[] = [];

  let actual = inicio;

  while (actual.getTime() <= final.getTime()) {

    dias.push({
      fecha: actual,

      perteneceAlMes:
        actual.getMonth() === fecha.getMonth() &&
        actual.getFullYear() === fecha.getFullYear(),
    });

    actual = sumarDias(actual, 1);
  }

  return dias;
}

// Buscar eventos que ocurren durante un día.

export function obtenerEventosDelDia(
  eventos: Evento[],
  fecha: Date
): Evento[] {

  const inicio = inicioDelDia(fecha);

  const siguienteDia = sumarDias(inicio, 1);

  return eventos.filter(evento =>

    evento.fechaInicio.getTime() <
      siguienteDia.getTime() &&

    evento.fechaFinal.getTime() >=
      inicio.getTime()

  ).sort(
    (a, b) =>
      a.fechaInicio.getTime() -
      b.fechaInicio.getTime()
  );
}

// Avanzar o retroceder en el calendario.

export function desplazarCalendario(
  fecha: Date,
  vista: VistaCalendario,
  direccion: -1 | 1
): Date {

  if (vista === 'semanal') {
    return sumarDias(
      fecha,
      direccion * 7
    );
  }

  return new Date(
    fecha.getFullYear(),
    fecha.getMonth() + direccion,
    1
  );
}

export function obtenerTituloCalendario(
  fecha: Date,
  vista: VistaCalendario
): string {

  if (vista === 'mensual') {
    return (
      `${MESES[fecha.getMonth()]} ` +
      `${fecha.getFullYear()}`
    );
  }

  const lunes = inicioDeSemana(fecha);
  const domingo = sumarDias(lunes, 6);

  if (
    lunes.getMonth() === domingo.getMonth() &&
    lunes.getFullYear() === domingo.getFullYear()
  ) {
    return (
      `${lunes.getDate()} - ${domingo.getDate()} de ` +
      `${MESES[lunes.getMonth()]} ` +
      `${lunes.getFullYear()}`
    );
  }

  return (
    `${lunes.getDate()} de ` +
    `${MESES[lunes.getMonth()]} ${lunes.getFullYear()} - ` +
    `${domingo.getDate()} de ` +
    `${MESES[domingo.getMonth()]} ${domingo.getFullYear()}`
  );
}