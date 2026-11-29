import type { Perfil } from '../entities/Perfil';

export interface PerfilRepository {
  obtenerPorAutenticador(
    idAutenticador: string
  ): Promise<Perfil | null>;
}