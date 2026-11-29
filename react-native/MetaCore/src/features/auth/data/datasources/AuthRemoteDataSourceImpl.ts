import type { RobleApiClient } from 'roble-client';

import { AuthUser } from '../../domain/entities/AuthUser';
import type { DatosRegistro } from '../../domain/entities/DatosRegistro';
import type { AuthRemoteDataSource } from './AuthRemoteDataSource';

export class AuthRemoteDataSourceImpl
  implements AuthRemoteDataSource {

  constructor(private readonly roble: RobleApiClient) {}

  private mapearUsuario(user: {
    userId: string;
    email: string;
    name: string;
  }): AuthUser {
    return new AuthUser(
      user.userId,
      user.email,
      user.name
    );
  }

  private entero(valor: unknown): number | null {
    if (
      typeof valor !== 'number' &&
      typeof valor !== 'string'
    ) {
      return null;
    }

    const texto = String(valor).trim();

    if (!/^[+-]?\d+$/.test(texto)) {
      return null;
    }

    const numero = Number(texto);

    return Number.isSafeInteger(numero) ? numero : null;
  }

  // Iniciar sesión.

  async login(params: {
    email: string;
    password: string;
  }): Promise<AuthUser> {
    const user = await this.roble.login({
      email: params.email,
      password: params.password,
    });

    return this.mapearUsuario(user);
  }

  // Registrar cuenta en Roble Auth.

  async registrar(params: {
    email: string;
    password: string;
    name: string;
  }): Promise<void> {
    await this.roble.register({
      email: params.email,
      password: params.password,
      name: params.name,
    });
  }

  // Generar identificador del usuario.

  private async obtenerSiguienteIdUsuario(): Promise<number> {
    const usuarios = await this.roble.read('usuario');

    let mayorId = 0;

    for (const usuario of usuarios) {
      const id = this.entero(usuario['id_usuario']);

      if (id === null) {
        throw new Error(
          'Existe un identificador de usuario inválido.'
        );
      }

      mayorId = Math.max(mayorId, id);
    }

    const siguienteId = mayorId + 1;

    if (!Number.isSafeInteger(siguienteId)) {
      throw new Error(
        'No se pudo generar un identificador válido.'
      );
    }

    return siguienteId;
  }

  // Crear perfil de la cuenta autenticada.

  private async crearPerfil(
    datos: DatosRegistro
  ): Promise<void> {
    const usuarioAuth = await this.roble.currentUser();

    if (!usuarioAuth?.userId) {
      throw new Error(
        'No se pudo identificar al usuario autenticado.'
      );
    }

    const idAutenticador = usuarioAuth.userId;

    if (
      usuarioAuth.email.trim().toLowerCase() !==
      datos.email.trim().toLowerCase()
    ) {
      throw new Error(
        'El correo no coincide con la cuenta autenticada.'
      );
    }

    const existentes = await this.roble.read('usuario', {
      id_autenticador: idAutenticador,
    });

    if (existentes.length > 1) {
      throw new Error(
        'La cuenta tiene varios perfiles asociados.'
      );
    }

    if (existentes.length === 1) {
      return;
    }

    const correosExistentes = await this.roble.read('usuario', {
      correo_institucional: usuarioAuth.email,
    });

    if (correosExistentes.length > 0) {
      throw new Error(
        'El correo ya está asociado a otro perfil.'
      );
    }

    for (let intento = 1; intento <= 5; intento++) {
      const idUsuario =
        await this.obtenerSiguienteIdUsuario();

      try {
        await this.roble.create('usuario', {
          id_usuario: idUsuario,
          nombre_usuario: datos.name.trim(),
          correo_institucional: usuarioAuth.email,
          carrera: datos.carrera.trim(),
          semestre: datos.semestre,
          id_autenticador: idAutenticador,
          numero_proyectos: null,
          calificacion_usuario: null,
        });

      } catch (error) {
        // Comprobar si el perfil alcanzó a guardarse.

        const perfiles = await this.roble.read('usuario', {
          id_autenticador: idAutenticador,
        });

        if (perfiles.length === 1) {
          return;
        }

        if (perfiles.length > 1) {
          throw new Error(
            'Se encontraron perfiles duplicados.'
          );
        }

        // Reintentar si otro usuario ocupó el ID.

        const idOcupado = await this.roble.read('usuario', {
          id_usuario: idUsuario,
        });

        if (
          idOcupado.length === 0 ||
          intento === 5
        ) {
          throw error;
        }

        continue;
      }

      const perfilCreado = await this.roble.read('usuario', {
        id_autenticador: idAutenticador,
      });

      if (perfilCreado.length !== 1) {
        throw new Error(
          'No se pudo confirmar la creación del perfil.'
        );
      }

      return;
    }

    throw new Error('No se pudo crear el perfil.');
  }

  // Registro completo: cuenta y perfil.

  async registrarConPerfil(
    datos: DatosRegistro
  ): Promise<void> {
    await this.registrar({
      name: datos.name,
      email: datos.email,
      password: datos.password,
    });

    try {
      await this.completarRegistro(datos);

    } catch (error) {
      const mensaje =
        error instanceof Error
          ? error.message
          : String(error);

      throw new Error(
        'La cuenta fue registrada en Roble Auth, ' +
        'pero falta confirmar el perfil. ' +
        'Utiliza Completar registro. ' +
        mensaje
      );
    }
  }

  // Recuperar un registro incompleto sin crear otra cuenta.

  async completarRegistro(
    datos: DatosRegistro
  ): Promise<void> {
    if (
      !datos.name.trim() ||
      !datos.carrera.trim() ||
      !Number.isSafeInteger(datos.semestre) ||
      datos.semestre <= 0
    ) {
      throw new Error('Los datos del perfil no son válidos.');
    }

    try {
      await this.login({
        email: datos.email,
        password: datos.password,
      });

      await this.crearPerfil(datos);

    } finally {
      if (this.roble.isLoggedIn) {
        await this.roble.logout();
      }
    }
  }

  // Obtener usuario autenticado.

  async obtenerUsuarioActual(): Promise<AuthUser | null> {
    if (!this.roble.isLoggedIn) {
      return null;
    }

    const user = await this.roble.currentUser();

    if (!user) {
      return null;
    }

    return this.mapearUsuario(user);
  }

  async restaurarSesion(): Promise<void> {
    await this.roble.restoreSession();
  }

  async logout(): Promise<void> {
    await this.roble.logout();
  }

  get estaAutenticado(): boolean {
    return this.roble.isLoggedIn;
  }
}