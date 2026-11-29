
// Datos que recibirán los desplegables.

import { RobleClient } from "@/core/roble/RobleClient";

export type ProjectOptions = {
  categories: string[];
  roles: string[];
  skills: string[];
  types: string[];
};

// Normaliza nombres para evitar duplicados.
function normalizar(nombre: string): string {
  return nombre
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

// Extrae los nombres de los registros de Roble.
function obtenerNombres(
  registros: Record<string, unknown>[],
  campos: string[]
): string[] {

  const opciones = new Map<string, string>();

  for (const registro of registros) {

    for (const campo of campos) {
      const nombre = registro[campo];

      if (typeof nombre !== 'string') continue;

      const texto = nombre.trim();

      if (!texto) continue;

      opciones.set(normalizar(texto), texto);
      break;
    }
  }

  return Array.from(opciones.values()).sort(
    (a, b) => a.localeCompare(b, 'es')
  );
}

/**
 * Consulta los catálogos de Roble
 * para construir las opciones del formulario.
 */
export async function loadProjectOptions(): Promise<ProjectOptions> {

  const roble = RobleClient.instance;

  const [
    categorias,
    roles,
    habilidades,
    tipos,
  ] = await Promise.all([
    roble.read('categoria'),
    roble.read('rol'),
    roble.read('habilidad'),
    roble.read('tipo_proyecto'),
  ]);

  const categories = obtenerNombres(
    categorias,
    ['nombre_categoria', 'categoria', 'nombre']
  );

  const rolesDisponibles = obtenerNombres(
    roles,
    ['nombre_rol', 'rol', 'nombre']
  ).filter(
    nombre =>
      !['lider', 'lider de proyecto'].includes(
        normalizar(nombre)
      )
  );

  const skills = obtenerNombres(
    habilidades,
    ['nombre_habilidad', 'habilidad', 'nombre']
  );

  const types = obtenerNombres(
    tipos,
    ['nombre_tipo_proyecto', 'tipo_proyecto', 'nombre']
  );

  if (
    categories.length === 0 ||
    rolesDisponibles.length === 0 ||
    skills.length === 0 ||
    types.length === 0
  ) {
    throw new Error(
      'No fue posible cargar todos los catálogos de Roble.'
    );
  }

  return {
    categories,
    roles: rolesDisponibles,
    skills,
    types,
  };
}