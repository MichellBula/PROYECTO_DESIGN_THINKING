export type UsuarioStats = {
  numeroProyectos: number | null;
  calificacionUsuario: number | null;
};

export type ProyectoStats = {
  idProyecto: number | null;
  idCreador: number | null;
  calificacion: number | null;
};

export type IntegranteStats = {
  idProyecto: number | null;
  idUsuario: number | null;
};

export type UsuarioStatsRegistro = {
  robleId: string;
};