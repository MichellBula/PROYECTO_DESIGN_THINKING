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

// Board
import { BoardRepositoryImpl } from '@/features/board/data/repositories/BoardRepositoryImpl';

// Collaboration
import { ChatLocalDataSource } from '@/features/collaboration/data/datasources/ChatLocalDataSource';
import { ChatRepositoryImpl } from '@/features/collaboration/data/repositories/ChatRepositoryImpl';

// Projects
import { ProjectLocalDataSource } from '@/features/projects/data/datasources/ProjectLocalDataSource';
import { ProjectRepositoryImpl } from '@/features/projects/data/repositories/ProjectRepositoryImpl';

// Profile
import { UsuarioStatsRemoteDataSource } from '@/features/profile/data/datasources/UsuarioStatsRemoteDataSource';
import { UsuarioStatsRepositoryImpl } from '@/features/profile/data/repositories/UsuarioStatsRepositoryImpl';
import { UsuarioStatsService } from '@/features/profile/domain/services/UsuarioStatsService';

import { PerfilRemoteDataSource } from '@/features/profile/data/datasources/PerfilRemoteDataSource';
import { SolicitudRemoteDataSource } from '@/features/projects/data/datasources/SolicitudRemoteDataSource';
import { Container } from './container';
import { TOKENS } from './tokens';

import { PerfilRepositoryImpl } from '@/features/profile/data/repositories/PerfilRepositoryImpl';
import { SolicitudRepositoryImpl } from '@/features/projects/data/repositories/SolicitudRepositoryImpl';
export const appContainer = new Container();


const solicitudDataSource =
  new SolicitudRemoteDataSource(RobleClient.instance);

appContainer.register(
  TOKENS.SolicitudRepository,
  new SolicitudRepositoryImpl(solicitudDataSource)
);

const perfilDataSource =
  new PerfilRemoteDataSource(RobleClient.instance);

appContainer.register(
  TOKENS.PerfilRepository,
  new PerfilRepositoryImpl(perfilDataSource)
);


// ======================================================
// AUTENTICACIÓN
// ======================================================

const authDataSource =
  new AuthRemoteDataSourceImpl(RobleClient.instance);

appContainer.register(
  TOKENS.AuthRepository,
  new AuthRepositoryImpl(authDataSource)
);

// ======================================================
// AVANCES
// ======================================================

const avanceDataSource =
  new AvanceRemoteDatasource(RobleClient.instance);

appContainer.register(
  TOKENS.AvanceRepository,
  new AvanceRepositoryImpl(avanceDataSource)
);

// ======================================================
// COMENTARIOS
// ======================================================

const comentarioDataSource =
  new ComentarioRemoteDatasource(RobleClient.instance);

appContainer.register(
  TOKENS.ComentarioRepository,
  new ComentarioRepositoryImpl(comentarioDataSource)
);

// ======================================================
// TABLERO
// ======================================================

appContainer.register(
  TOKENS.BoardRepository,
  new BoardRepositoryImpl()
);

// ======================================================
// CHATS
// ======================================================

const chatDataSource =
  new ChatLocalDataSource();

appContainer.register(
  TOKENS.ChatRepository,
  new ChatRepositoryImpl(chatDataSource)
);

// ======================================================
// PROYECTOS
// ======================================================

const projectDataSource =
  new ProjectLocalDataSource();

appContainer.register(
  TOKENS.ProjectRepository,
  new ProjectRepositoryImpl(projectDataSource)
);

// ======================================================
// ESTADÍSTICAS DEL USUARIO
// ======================================================

const usuarioStatsDataSource =
  new UsuarioStatsRemoteDataSource(
    RobleClient.instance
  );

appContainer.register(
  TOKENS.UsuarioStatsRepository,
  new UsuarioStatsRepositoryImpl(
    usuarioStatsDataSource
  )
);

appContainer.register(
  TOKENS.UsuarioStatsService,
  new UsuarioStatsService(
    appContainer.resolve(
      TOKENS.UsuarioStatsRepository
    )
  )
);

// ======================================================
// REPOSITORIOS
// ======================================================

export const authRepository =
  appContainer.resolve(TOKENS.AuthRepository);

export const avanceRepository =
  appContainer.resolve(TOKENS.AvanceRepository);

export const comentarioRepository =
  appContainer.resolve(TOKENS.ComentarioRepository);

export const boardRepository =
  appContainer.resolve(TOKENS.BoardRepository);

export const chatRepository =
  appContainer.resolve(TOKENS.ChatRepository);

export const projectRepository =
  appContainer.resolve(TOKENS.ProjectRepository);

export const usuarioStatsRepository =
  appContainer.resolve(
    TOKENS.UsuarioStatsRepository
  );

// ======================================================
// SERVICIOS
// ======================================================

export const usuarioStatsService =
  appContainer.resolve(
    TOKENS.UsuarioStatsService
  );