import type { MiProyecto } from '../entities/MiProyecto';

export interface MisProyectosRepository {
  obtenerMisProyectos(): Promise<MiProyecto[]>;

  obtenerProyecto(
    idProyecto: number
  ): Promise<MiProyecto>;
}