import type { RobleApiClient } from 'roble-client';

import type {
    MiProyecto,
    ParticipanteProyecto,
    RolProyecto,
} from '../../domain/entities/MiProyecto';

type Registro = Record<string, unknown>;

export class MisProyectosRemoteDataSource {
  constructor(
    private readonly roble: RobleApiClient
  ) {}

  private entero(valor: unknown): number | null {
    if (
      valor === null ||
      valor === undefined ||
      !/^\d+$/.test(String(valor).trim())
    ) {
      return null;
    }

    const numero = Number(valor);

    return Number.isSafeInteger(numero)
      ? numero
      : null;
  }

  private texto(valor: unknown): string {
    return typeof valor === 'string'
      ? valor.trim()
      : '';
  }

  private async obtenerUsuarioActual(): Promise<number> {
    const usuarioAuth = await this.roble.currentUser();

    if (!usuarioAuth?.userId) {
      throw new Error('Debes iniciar sesión.');
    }

    const usuarios = await this.roble.read(
      'usuario',
      {
        id_autenticador: usuarioAuth.userId,
      }
    );

    if (usuarios.length !== 1) {
      throw new Error(
        'No se encontró un perfil válido.'
      );
    }

    const idUsuario = this.entero(
      usuarios[0]['id_usuario']
    );

    if (idUsuario === null) {
      throw new Error('El usuario no tiene un ID válido.');
    }

    return idUsuario;
  }

  private async mapearProyecto(
    proyecto: Registro,
    idUsuario: number,
    categorias: Registro[],
    catalogoRoles: Registro[]
  ): Promise<MiProyecto> {

    const idProyecto = this.entero(
      proyecto['id_proyecto']
    );

    const idCreador = this.entero(
      proyecto['id_creador']
    );

    if (idProyecto === null || idCreador === null) {
      throw new Error(
        'El proyecto contiene identificadores inválidos.'
      );
    }

    const [
      integrantesRaw,
      rolesRaw,
      convocatorias,
      creadores,
    ] = await Promise.all([
      this.roble.read('integrantes', {
        id_proyecto: idProyecto,
      }),

      this.roble.read('proyecto_roles', {
        id_proyecto: idProyecto,
      }),

      this.roble.read('convocatoria', {
        id_proyecto: idProyecto,
      }),

      this.roble.read('usuario', {
        id_usuario: idCreador,
      }),
    ]);

    // Verificar pertenencia al proyecto.

    const pertenece =
      idCreador === idUsuario ||
      integrantesRaw.some(
        integrante =>
          this.entero(integrante['id_usuario']) ===
          idUsuario
      );

    if (!pertenece) {
      throw new Error(
        'No perteneces a este proyecto.'
      );
    }

    const nombresRoles = new Map<number, string>();

    for (const rol of catalogoRoles) {
      const id = this.entero(rol['id_rol']);

      if (id !== null) {
        nombresRoles.set(
          id,
          this.texto(rol['nombre_rol'])
        );
      }
    }

    // Consultar nombres de integrantes.

    const integrantesPorId =
      new Map<number, ParticipanteProyecto>();

    for (const integrante of integrantesRaw) {
      const idIntegrante = this.entero(
        integrante['id_usuario']
      );

      const idRol = this.entero(
        integrante['id_rol']
      );

      if (idIntegrante === null) continue;

      const usuarios = await this.roble.read(
        'usuario',
        {
          id_usuario: idIntegrante,
        }
      );

      const nombre = this.texto(
        usuarios[0]?.['nombre_usuario']
      );

      integrantesPorId.set(idIntegrante, {
        idUsuario: idIntegrante,
        nombre: nombre || 'Usuario',

        rol:
          (idRol !== null ? nombresRoles.get(idRol)?.trim() : null) ||
          (idIntegrante === idCreador ? 'Líder' : 'Integrante'),
      });
    }

    // Incluir al líder sin duplicarlo.

    const lider =
      this.texto(creadores[0]?.['nombre_usuario']) ||
      'Usuario';

    const creadorRegistrado = integrantesPorId.get(idCreador);

    integrantesPorId.set(idCreador, {
      idUsuario: idCreador,
      nombre: lider,
      rol: creadorRegistrado?.rol ?? 'Líder',
    });

    const integrantes = [
      ...integrantesPorId.values(),
    ];

    // Consultar roles y calcular vacantes.

    const roles: RolProyecto[] = [];

    let vacantes = 0;

    for (const relacion of rolesRaw) {
      const id = this.entero(
        relacion['id_proyecto_rol']
      );

      const idRol = this.entero(
        relacion['id_rol']
      );

      const cantidad = this.entero(
        relacion['cantidad']
      );

      if (
        id === null ||
        idRol === null ||
        cantidad === null
      ) {
        continue;
      }

      roles.push({
        id,
        nombre:
          nombresRoles.get(idRol) ?? 'Rol',
        cantidad,
      });

      const ocupados = new Set(
        integrantesRaw
          .filter(
            integrante =>
              this.entero(integrante['id_rol']) ===
              idRol
          )
          .map(
            integrante =>
              this.entero(integrante['id_usuario'])
          )
          .filter(id => id !== null)
      ).size;

      vacantes += Math.max(
        0,
        cantidad - ocupados
      );
    }

    // Consultar categoría.

    const idCategoria = this.entero(
      proyecto['id_categoria']
    );

    const categoria = categorias.find(
      item =>
        this.entero(item['id_categoria']) ===
        idCategoria
    );

    // Consultar cierre de convocatoria.

    const fechas = convocatorias
      .map(item => this.texto(item['fecha_final']))
      .filter(
        fecha =>
          fecha &&
          !Number.isNaN(new Date(fecha).getTime())
      )
      .sort(
        (a, b) =>
          new Date(b).getTime() -
          new Date(a).getTime()
      );

    const miRol =
      integrantesPorId.get(idUsuario)?.rol ??
      'Integrante';

    return {
      idProyecto,

      idCreador,

      nombre: this.texto(proyecto['nombre']),

      categoria:
        this.texto(categoria?.['nombre_categoria']) ||
        'Sin categoría',

      descripcion:
        this.texto(proyecto['descripcion']),

      objetivo:
        this.texto(proyecto['objetivo_general']),

      requisitos:
        this.texto(proyecto['requisitos'])
          .split(/[,;\n]/)
          .map(item => item.trim())
          .filter(Boolean),

      lider,

      miRol,

      fechaCierre: fechas[0] ?? '',

      integrantes,

      roles,

      vacantes,

      // Pendiente de conectar con avances reales.
      progreso: null,
    };
  }

  async obtenerMisProyectos(): Promise<MiProyecto[]> {
    const idUsuario = await this.obtenerUsuarioActual();

    const [
      creados,
      participaciones,
      categorias,
      catalogoRoles,
    ] = await Promise.all([
      this.roble.read('proyecto', {
        id_creador: idUsuario,
      }),

      this.roble.read('integrantes', {
        id_usuario: idUsuario,
      }),

      this.roble.read('categoria'),

      this.roble.read('rol'),
    ]);

    const proyectosPorId =
      new Map<number, Registro>();

    for (const proyecto of creados) {
      const id = this.entero(
        proyecto['id_proyecto']
      );

      if (id !== null) {
        proyectosPorId.set(id, proyecto);
      }
    }

    const pendientes = new Set<number>();

    for (const participacion of participaciones) {
      const idProyecto = this.entero(
        participacion['id_proyecto']
      );

      if (
        idProyecto !== null &&
        !proyectosPorId.has(idProyecto)
      ) {
        pendientes.add(idProyecto);
      }
    }

    for (const idProyecto of pendientes) {
      const proyectos = await this.roble.read(
        'proyecto',
        {
          id_proyecto: idProyecto,
        }
      );

      if (proyectos.length === 1) {
        proyectosPorId.set(
          idProyecto,
          proyectos[0]
        );
      }
    }

    return Promise.all(
      [...proyectosPorId.values()].map(proyecto =>
        this.mapearProyecto(
          proyecto,
          idUsuario,
          categorias,
          catalogoRoles
        )
      )
    );
  }

  async obtenerProyecto(
    idProyecto: number
  ): Promise<MiProyecto> {

    if (
      !Number.isSafeInteger(idProyecto) ||
      idProyecto <= 0
    ) {
      throw new Error(
        'El identificador del proyecto no es válido.'
      );
    }

    const idUsuario = await this.obtenerUsuarioActual();

    const [
      proyectos,
      categorias,
      catalogoRoles,
    ] = await Promise.all([
      this.roble.read('proyecto', {
        id_proyecto: idProyecto,
      }),

      this.roble.read('categoria'),

      this.roble.read('rol'),
    ]);

    if (proyectos.length !== 1) {
      throw new Error(
        'No se encontró el proyecto.'
      );
    }

    return this.mapearProyecto(
      proyectos[0],
      idUsuario,
      categorias,
      catalogoRoles
    );
  }
}
