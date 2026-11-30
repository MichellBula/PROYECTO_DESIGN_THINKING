import { RobleClient } from '@/core/roble/RobleClient';

// Auth
import { AuthRemoteDataSourceImpl } from '@/features/auth/data/datasources/AuthRemoteDataSourceImpl';
import { AuthRepositoryImpl } from '@/features/auth/data/repositories/AuthRepositoryImpl';

// Avance
import { AvanceRemoteDatasource } from '@/features/avance/data/datasources/AvanceRemoteDatasource';
import { AvanceRepositoryImpl } from '@/features/avance/data/repositories/AvanceRepositoryImpl';

// Comentario
import { ComentarioRemoteDatasource } from '@/features/comentario/data/datasources/ComentarioRemoteDatasource';
import { ComentarioRepositoryImpl } from '@/features/comentario/data/repositories/ComentarioRepositoryImpl';

// Home
import { HomeRemoteDataSource } from '@/features/home/data/datasources/HomeRemoteDataSource';
import { HomeRepositoryImpl } from '@/features/home/data/repositories/HomeRepositoryImpl';

// Buscar
import { BuscarRemoteDatasource } from '@/features/buscar/data/datasources/BuscarRemoteDatasource';
import { BuscarRobleReaders } from '@/features/buscar/data/datasources/BuscarRobleReaders';
import { BuscarRepositoryImpl } from '@/features/buscar/data/repositories/BuscarRepositoryImpl';

// Board
import { BoardRepositoryImpl } from '@/features/board/data/repositories/BoardRepositoryImpl';

// Collaboration
import { ChatRemoteDataSource } from '@/features/collaboration/data/datasources/ChatRemoteDataSource';
import { ChatRepositoryImpl } from '@/features/collaboration/data/repositories/ChatRepositoryImpl';

// Projects
import { ProjectLocalDataSource } from '@/features/projects/data/datasources/ProjectLocalDataSource';
import { ProjectRepositoryImpl } from '@/features/projects/data/repositories/ProjectRepositoryImpl';

// Mis proyectos
import { MisProyectosRemoteDataSource } from '@/features/projects/data/datasources/MisProyectosRemoteDataSource';
import { MisProyectosRepositoryImpl } from '@/features/projects/data/repositories/MisProyectosRepositoryImpl';

// Solicitudes
import { SolicitudCreateRemoteDataSource } from '@/features/projects/data/datasources/SolicitudCreateRemoteDataSource';
import { SolicitudRemoteDataSource } from '@/features/projects/data/datasources/SolicitudRemoteDataSource';
import { SolicitudRepositoryImpl } from '@/features/projects/data/repositories/SolicitudRepositoryImpl';

// Crear proyecto
import { CreateProjectRemoteDataSource } from '@/features/create-project/data/datasources/CreateProjectRemoteDataSource';
import { CreateProjectRepositoryImpl } from '@/features/create-project/data/repositories/CreateProjectRepositoryImpl';

// Profile
import { PerfilRemoteDataSource } from '@/features/profile/data/datasources/PerfilRemoteDataSource';
import { UsuarioStatsRemoteDataSource } from '@/features/profile/data/datasources/UsuarioStatsRemoteDataSource';
import { PerfilRepositoryImpl } from '@/features/profile/data/repositories/PerfilRepositoryImpl';
import { UsuarioStatsRepositoryImpl } from '@/features/profile/data/repositories/UsuarioStatsRepositoryImpl';
import { UsuarioStatsService } from '@/features/profile/domain/services/UsuarioStatsService';

// Eventos
import { EventoRemoteDataSource } from '@/features/evento/data/datasources/EventoRemoteDataSource';
import { EventoRepositoryImpl } from '@/features/evento/data/repositories/EventoRepositoryImpl';

// Etapas
import { EtapaRemoteDataSource } from '@/features/etapa/data/datasources/EtapaRemoteDataSource';
import { EtapaRepositoryImpl } from '@/features/etapa/data/repositories/EtapaRepositoryImpl';

import { Container } from './container';
import { TOKENS } from './tokens';

export const appContainer = new Container();

// AUTENTICACIÓN

const authDataSource =
  new AuthRemoteDataSourceImpl(RobleClient.instance);

appContainer.register(
  TOKENS.AuthRepository,
  new AuthRepositoryImpl(authDataSource)
);

// AVANCES

const avanceDataSource =
  new AvanceRemoteDatasource(RobleClient.instance);

appContainer.register(
  TOKENS.AvanceRepository,
  new AvanceRepositoryImpl(avanceDataSource)
);

// COMENTARIOS

const comentarioDataSource =
  new ComentarioRemoteDatasource(RobleClient.instance);

appContainer.register(
  TOKENS.ComentarioRepository,
  new ComentarioRepositoryImpl(comentarioDataSource)
);

// HOME

const homeDataSource =
  new HomeRemoteDataSource(RobleClient.instance);

appContainer.register(
  TOKENS.HomeRepository,
  new HomeRepositoryImpl(
    homeDataSource,
    appContainer.resolve(TOKENS.ComentarioRepository)
  )
);

// BUSCAR

const buscarReaders =
  new BuscarRobleReaders(RobleClient.instance);

const buscarDataSource = new BuscarRemoteDatasource(
  RobleClient.instance,
  buscarReaders,
  buscarReaders,
  buscarReaders,
  buscarReaders
);

appContainer.register(
  TOKENS.BuscarRepository,
  new BuscarRepositoryImpl(buscarDataSource)
);

// TABLERO

appContainer.register(
  TOKENS.BoardRepository,
  new BoardRepositoryImpl()
);

// CHATS

const chatDataSource = new ChatRemoteDataSource(
  RobleClient.instance,
  process.env.EXPO_PUBLIC_ROBLE_CHAT_ENABLED === 'true'
);

appContainer.register(
  TOKENS.ChatRepository,
  new ChatRepositoryImpl(chatDataSource)
);

// PROYECTOS

const projectDataSource =
  new ProjectLocalDataSource();

appContainer.register(
  TOKENS.ProjectRepository,
  new ProjectRepositoryImpl(projectDataSource)
);

// MIS PROYECTOS

const misProyectosDataSource =
  new MisProyectosRemoteDataSource(RobleClient.instance);

appContainer.register(
  TOKENS.MisProyectosRepository,
  new MisProyectosRepositoryImpl(misProyectosDataSource)
);

// CREAR PROYECTO

const createProjectDataSource =
  new CreateProjectRemoteDataSource(RobleClient.instance);

appContainer.register(
  TOKENS.CreateProjectRepository,
  new CreateProjectRepositoryImpl(createProjectDataSource)
);

// SOLICITUDES

const solicitudDataSource =
  new SolicitudRemoteDataSource(RobleClient.instance);

const solicitudCreateDataSource =
  new SolicitudCreateRemoteDataSource(RobleClient.instance);

appContainer.register(
  TOKENS.SolicitudRepository,
  new SolicitudRepositoryImpl(
    solicitudDataSource,
    solicitudCreateDataSource
  )
);

// PERFIL

const perfilDataSource =
  new PerfilRemoteDataSource(RobleClient.instance);

appContainer.register(
  TOKENS.PerfilRepository,
  new PerfilRepositoryImpl(perfilDataSource)
);

// ESTADÍSTICAS

const usuarioStatsDataSource =
  new UsuarioStatsRemoteDataSource(RobleClient.instance);

appContainer.register(
  TOKENS.UsuarioStatsRepository,
  new UsuarioStatsRepositoryImpl(usuarioStatsDataSource)
);

appContainer.register(
  TOKENS.UsuarioStatsService,
  new UsuarioStatsService(
    appContainer.resolve(TOKENS.UsuarioStatsRepository)
  )
);

// EVENTOS

const eventoDataSource =
  new EventoRemoteDataSource(RobleClient.instance);

appContainer.register(
  TOKENS.EventoRepository,
  new EventoRepositoryImpl(eventoDataSource)
);

// ETAPAS

const etapaDataSource =
  new EtapaRemoteDataSource(RobleClient.instance);

appContainer.register(
  TOKENS.EtapaRepository,
  new EtapaRepositoryImpl(etapaDataSource)
);

// REPOSITORIOS DISPONIBLES

export const authRepository =
  appContainer.resolve(TOKENS.AuthRepository);

export const avanceRepository =
  appContainer.resolve(TOKENS.AvanceRepository);

export const comentarioRepository =
  appContainer.resolve(TOKENS.ComentarioRepository);

export const homeRepository =
  appContainer.resolve(TOKENS.HomeRepository);

export const buscarRepository =
  appContainer.resolve(TOKENS.BuscarRepository);

export const boardRepository =
  appContainer.resolve(TOKENS.BoardRepository);

export const chatRepository =
  appContainer.resolve(TOKENS.ChatRepository);

export const projectRepository =
  appContainer.resolve(TOKENS.ProjectRepository);

export const createProjectRepository =
  appContainer.resolve(TOKENS.CreateProjectRepository);

export const solicitudRepository =
  appContainer.resolve(TOKENS.SolicitudRepository);

export const perfilRepository =
  appContainer.resolve(TOKENS.PerfilRepository);

export const usuarioStatsRepository =
  appContainer.resolve(TOKENS.UsuarioStatsRepository);

export const eventoRepository =
  appContainer.resolve(TOKENS.EventoRepository);

export const etapaRepository =
  appContainer.resolve(TOKENS.EtapaRepository);

export const misProyectosRepository =
  appContainer.resolve(TOKENS.MisProyectosRepository);

// SERVICIOS

export const usuarioStatsService =
  appContainer.resolve(TOKENS.UsuarioStatsService);