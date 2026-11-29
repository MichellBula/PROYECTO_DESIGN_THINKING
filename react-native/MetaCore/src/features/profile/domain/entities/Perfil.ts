export interface ProyectoPerfil {
  idProyecto: number;
  nombre: string;
  descripcion: string;
  rol: string | null;
}

export interface Perfil {
  idUsuario: number;
  idAutenticador: string;

  nombreUsuario: string;
  correoInstitucional: string;
  carrera: string;
  semestre: number | null;

  calificacionUsuario: number | null;
  numeroProyectos: number;
  numeroLikes: number;

  habilidades: string[];
  proyectos: ProyectoPerfil[];
}