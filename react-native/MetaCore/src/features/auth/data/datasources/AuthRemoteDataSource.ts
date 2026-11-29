import type { AuthUser } from '../../domain/entities/AuthUser';
import type { DatosRegistro } from '../../domain/entities/DatosRegistro';

export interface AuthRemoteDataSource {
  login(params: {
    email: string;
    password: string;
  }): Promise<AuthUser>;

  registrar(params: {
    email: string;
    password: string;
    name: string;
  }): Promise<void>;

  registrarConPerfil(datos: DatosRegistro): Promise<void>;

  completarRegistro(datos: DatosRegistro): Promise<void>;

  obtenerUsuarioActual(): Promise<AuthUser | null>;

  restaurarSesion(): Promise<void>;

  logout(): Promise<void>;

  readonly estaAutenticado: boolean;
}