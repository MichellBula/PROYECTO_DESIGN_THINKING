import type { AuthUser } from '../../domain/entities/AuthUser';
import type { DatosRegistro } from '../../domain/entities/DatosRegistro';
import type { AuthRepository } from '../../domain/repositories/AuthRepository';
import type { AuthRemoteDataSource } from '../datasources/AuthRemoteDataSource';

export class AuthRepositoryImpl implements AuthRepository {

  constructor(
    private readonly remoteDataSource: AuthRemoteDataSource
  ) {}

  login(params: {
    email: string;
    password: string;
  }): Promise<AuthUser> {
    return this.remoteDataSource.login(params);
  }

  registrar(params: {
    email: string;
    password: string;
    name: string;
  }): Promise<void> {
    return this.remoteDataSource.registrar(params);
  }

  registrarConPerfil(
    datos: DatosRegistro
  ): Promise<void> {
    return this.remoteDataSource.registrarConPerfil(datos);
  }

  completarRegistro(
    datos: DatosRegistro
  ): Promise<void> {
    return this.remoteDataSource.completarRegistro(datos);
  }

  obtenerUsuarioActual(): Promise<AuthUser | null> {
    return this.remoteDataSource.obtenerUsuarioActual();
  }

  restaurarSesion(): Promise<void> {
    return this.remoteDataSource.restaurarSesion();
  }

  logout(): Promise<void> {
    return this.remoteDataSource.logout();
  }

  get estaAutenticado(): boolean {
    return this.remoteDataSource.estaAutenticado;
  }
}