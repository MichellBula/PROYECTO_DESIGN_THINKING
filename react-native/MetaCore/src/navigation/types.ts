import type {
  NavigatorScreenParams,
} from '@react-navigation/native';
import type { ProjectMember } from '@/features/collaboration/domain/entities/ProjectMember';

export type MainTabParamList = {
  Home: undefined;
  Buscar: undefined;
  CrearProyecto: undefined;
  MisProyectos: undefined;
  Perfil: undefined;
};

export type RootStackParamList = {
  MainTabs:
    | NavigatorScreenParams<MainTabParamList>
    | undefined;

  Configuracion: undefined;

  Solicitudes: undefined;

  ProyectoDetalle: {
    id: string;
  };

  MiProyectoDetalle: {
    id: string;
  };

  Postular: {
    id: string;
  };

  ChatsProyecto: {
    projectId: string;
    projectName?: string;
    projectMembers?: ProjectMember[];
  };

  CrearGrupo: {
    projectId: string;
    roomId?: string;
  };

  ChatRoom: {
    projectId: string;
    roomId: string;
  };

  Tablero: {
    projectId: string;
    roomId: string;
  };

  EventosProyecto: {
    idProyecto: number;
    nombreProyecto: string;
  };

  AvancesProyecto: {
    idProyecto: number;
  };

  EtapaDetalle: {
    idProyecto: number;
    idEtapa: number;
  };

  CrearAvance: {
    idProyecto: number;
    idEtapa: number;
  };

  AvanceExitoso: {
    idProyecto: number;
    idEtapa: number;
  };
};
