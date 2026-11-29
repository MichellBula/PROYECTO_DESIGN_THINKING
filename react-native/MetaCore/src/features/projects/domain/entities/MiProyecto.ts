export interface ParticipanteProyecto {
  idUsuario: number;
  nombre: string;
  rol: string;
}

export interface RolProyecto {
  id: number;
  nombre: string;
  cantidad: number;
}

export interface MiProyecto {
  idProyecto: number;
  nombre: string;
  categoria: string;
  descripcion: string;
  objetivo: string;
  requisitos: string[];
  lider: string;
  idCreador: number;
  miRol: string;
  fechaCierre: string;
  integrantes: ParticipanteProyecto[];
  roles: RolProyecto[];
  vacantes: number;
  progreso: number | null;
}