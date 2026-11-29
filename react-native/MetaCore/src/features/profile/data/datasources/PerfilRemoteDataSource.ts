import type { RobleApiClient } from 'roble-client';

import type {
  Perfil,
  ProyectoPerfil,
} from '../../domain/entities/Perfil';

type RegistroRoble = Record<string, unknown>;

export class PerfilRemoteDataSource {
  constructor(
    private readonly roble: RobleApiClient
  ) {}

  // ======================================================
  // FUNCIONES AUXILIARES
  // ======================================================

  private texto(valor: unknown): string {
    return typeof valor === 'string'
      ? valor.trim()
      : '';
  }

  private entero(valor: unknown): number | null {
    if (valor === null || valor === undefined) {
      return null;
    }

    const texto = String(valor).trim();

    if (!/^\d+$/.test(texto)) {
      return null;
    }

    const numero = Number(texto);

    return Number.isSafeInteger(numero)
      ? numero
      : null;
  }

  private decimal(valor: unknown): number | null {
    if (
      valor === null ||
      valor === undefined ||
      String(valor).trim() === ''
    ) {
      return null;
    }

    const numero = Number(valor);

    return Number.isFinite(numero)
      ? numero
      : null;
  }

  // ======================================================
  // OBTENER PERFIL DEL USUARIO AUTENTICADO
  // ======================================================

  async obtenerPorAutenticador(
    idAutenticador: string
  ): Promise<Perfil | null> {


    // Diagnóstico temporal de tablas de solicitudes.

const tablas = [
  'solicitudes',
  'convocatoria',
  'integrantes',
  'proyecto_roles',
  'proyecto',
  'rol',
];

for (const tabla of tablas) {
  try {
    const registros = await this.roble.read(tabla);

    console.log(
      `COLUMNAS ${tabla.toUpperCase()}:`,
      JSON.stringify(
        Object.keys(registros[0] ?? {})
      )
    );

        console.log(
          `REGISTROS ${tabla.toUpperCase()}:`,
          registros.length
        );

      } catch (error) {
        console.error(
          `Error consultando ${tabla}:`,
          error
        );
      }
    }
    const usuarios = await this.roble.read(
      'usuario',
      { id_autenticador: idAutenticador }
    );

    if (usuarios.length === 0) {
      return null;
    }

    if (usuarios.length > 1) {
      throw new Error(
        'Existe más de un perfil asociado al usuario.'
      );
    }

    const usuario = usuarios[0];

    const idUsuario = this.entero(
      usuario['id_usuario']
    );

    if (idUsuario === null) {
      throw new Error(
        'El perfil no tiene un identificador válido.'
      );
    }

    const [
      habilidades,
      proyectos,
      numeroLikes,
    ] = await Promise.all([
      this.obtenerHabilidades(idUsuario),
      this.obtenerProyectos(idUsuario),
      this.obtenerLikes(idAutenticador),
    ]);

    return {
      idUsuario,
      idAutenticador,

      nombreUsuario: this.texto(
        usuario['nombre_usuario']
      ),

      correoInstitucional: this.texto(
        usuario['correo_institucional']
      ),

      carrera: this.texto(
        usuario['carrera']
      ),

      semestre: this.entero(
        usuario['semestre']
      ),

      calificacionUsuario: this.decimal(
        usuario['calificacion_usuario']
      ),

      numeroProyectos: proyectos.length,

      numeroLikes,
      habilidades,
      proyectos,
    };
  }

  // ======================================================
  // OBTENER HABILIDADES
  // ======================================================

  private async obtenerHabilidades(
    idUsuario: number
  ): Promise<string[]> {

    const relaciones = await this.roble.read(
      'usuario_habilidades',
      { id_usuario: idUsuario }
    );

    const ids = new Set<number>();

    for (const relacion of relaciones) {
      const id = this.entero(
        relacion['id_habilidad']
      );

      if (id !== null) {
        ids.add(id);
      }
    }

    if (ids.size === 0) {
      return [];
    }

    const habilidades = await this.roble.read(
      'habilidad'
    );

    const nombres: string[] = [];

    for (const habilidad of habilidades) {
      const id = this.entero(
        habilidad['id_habilidad']
      );

      const nombre = this.texto(
        habilidad['nombre_habilidad']
      );

      if (
        id !== null &&
        ids.has(id) &&
        nombre
      ) {
        nombres.push(nombre);
      }
    }

    return [...new Set(nombres)];
  }

  // ======================================================
  // OBTENER PROYECTOS DEL USUARIO
  // ======================================================

  private async obtenerProyectos(
    idUsuario: number
  ): Promise<ProyectoPerfil[]> {

    const [
      integrantes,
      proyectosCreados,
    ] = await Promise.all([
      this.roble.read(
        'integrantes',
        { id_usuario: idUsuario }
      ),

      this.roble.read(
        'proyecto',
        { id_creador: idUsuario }
      ),
    ]);

    const proyectosPorId =
      new Map<number, RegistroRoble>();

    const rolesPorProyecto =
      new Map<number, number>();

    // Agregar proyectos creados por el usuario.

    for (const proyecto of proyectosCreados) {
      const id = this.entero(
        proyecto['id_proyecto']
      );

      if (id !== null) {
        proyectosPorId.set(id, proyecto);
      }
    }

    // Obtener proyectos en los que participa.

    const idsPendientes = new Set<number>();

    for (const integrante of integrantes) {
      const idProyecto = this.entero(
        integrante['id_proyecto']
      );

      const idRol = this.entero(
        integrante['id_rol']
      );

      if (idProyecto === null) {
        continue;
      }

      if (idRol !== null) {
        rolesPorProyecto.set(
          idProyecto,
          idRol
        );
      }

      if (!proyectosPorId.has(idProyecto)) {
        idsPendientes.add(idProyecto);
      }
    }

    // Consultar proyectos pendientes.

    const registros = await Promise.all(
      [...idsPendientes].map(idProyecto =>
        this.roble.read(
          'proyecto',
          { id_proyecto: idProyecto }
        )
      )
    );

    for (const proyecto of registros.flat()) {
      const id = this.entero(
        proyecto['id_proyecto']
      );

      if (id !== null) {
        proyectosPorId.set(id, proyecto);
      }
    }

    // Consultar el catálogo de roles.

    const roles = rolesPorProyecto.size > 0
      ? await this.roble.read('rol')
      : [];

    const nombresRoles =
      new Map<number, string>();

    for (const rol of roles) {
      const id = this.entero(
        rol['id_rol']
      );

      if (id !== null) {
        nombresRoles.set(
          id,
          this.texto(rol['nombre_rol'])
        );
      }
    }

    // Construir la lista de proyectos del perfil.

    return [...proyectosPorId.entries()].map(
      ([idProyecto, proyecto]) => {

        const idCreador = this.entero(
          proyecto['id_creador']
        );

        const idRol =
          rolesPorProyecto.get(idProyecto);

        const rol =
          idCreador === idUsuario
            ? 'Líder de proyecto'
            : idRol !== undefined
              ? nombresRoles.get(idRol) ?? null
              : null;

        return {
          idProyecto,

          nombre: this.texto(
            proyecto['nombre']
          ),

          descripcion: this.texto(
            proyecto['descripcion']
          ),

          rol,
        };
      }
    );
  }

  // ======================================================
  // OBTENER LIKES RECIBIDOS POR EL USUARIO
  // ======================================================

  private async obtenerLikes(
    idAutenticador: string
  ): Promise<number> {

    // Consultar publicaciones de Roble.

    const publicaciones = await this.roble.read(
      'publicacion'
    );

    const ids = new Set<number>();

    // Identificar publicaciones cuyo propietario
    // corresponde al usuario autenticado.

    for (const publicacion of publicaciones) {

      const propietario = this.texto(
        publicacion['_owner']
      );

      if (propietario !== idAutenticador) {
        continue;
      }

      const idPublicacion = this.entero(
        publicacion['id_publicacion']
      );

      if (idPublicacion !== null) {
        ids.add(idPublicacion);
      }
    }

    // Si no tiene publicaciones propias,
    // no hay likes asociados a ellas.

    if (ids.size === 0) {
      return 0;
    }

    // Consultar likes de cada publicación.

    const likes = await Promise.all(
      [...ids].map(idPublicacion =>
        this.roble.read(
          'publicacion_likes',
          { id_publicacion: idPublicacion }
        )
      )
    );

    // Calcular el total de likes recibidos.

    return likes.reduce(
      (total, registros) =>
        total + registros.length,
      0
    );
  }
}