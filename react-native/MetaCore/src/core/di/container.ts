import type { AuthRepository } from '@/features/auth/domain/repositories/AuthRepository';

import type { AvanceRepository } from '@/features/avance/domain/repositories/AvanceRepository';

import type { ComentarioRepository } from '@/features/comentario/domain/repositories/ComentarioRepository';

import type { HomeRepository } from '@/features/home/domain/repositories/HomeRepository';

import type { BuscarRepository } from '@/features/buscar/domain/repositories/BuscarRepository';

import type { BoardRepository } from '@/features/board/domain/repositories/BoardRepository';

import type { ChatRepository } from '@/features/collaboration/domain/repositories/ChatRepository';

import type { ProjectRepository } from '@/features/projects/domain/repositories/ProjectRepository';

import type { SolicitudRepository } from '@/features/projects/domain/repositories/SolicitudRepository';

import type { PerfilRepository } from '@/features/profile/domain/repositories/PerfilRepository';

import type { UsuarioStatsRepository } from '@/features/profile/domain/repositories/UsuarioStatsRepository';

import type { UsuarioStatsService } from '@/features/profile/domain/services/UsuarioStatsService';

import { TOKENS } from './tokens';

type Dependencies = {
  [TOKENS.AuthRepository]: AuthRepository;
  [TOKENS.AvanceRepository]: AvanceRepository;
  [TOKENS.ComentarioRepository]: ComentarioRepository;
  [TOKENS.HomeRepository]: HomeRepository;
  [TOKENS.BuscarRepository]: BuscarRepository;
  [TOKENS.BoardRepository]: BoardRepository;
  [TOKENS.ChatRepository]: ChatRepository;
  [TOKENS.ProjectRepository]: ProjectRepository;
  [TOKENS.SolicitudRepository]: SolicitudRepository;
  [TOKENS.PerfilRepository]: PerfilRepository;
  [TOKENS.UsuarioStatsRepository]: UsuarioStatsRepository;
  [TOKENS.UsuarioStatsService]: UsuarioStatsService;
};

export class Container {

  private dependencies: Partial<Dependencies> = {};

  register<K extends keyof Dependencies>(
    token: K,
    dependency: Dependencies[K]
  ): void {
    this.dependencies[token] = dependency;
  }

  resolve<K extends keyof Dependencies>(
    token: K
  ): Dependencies[K] {

    const dependency = this.dependencies[token];

    if (dependency === undefined) {
      throw new Error(
        `Dependencia no registrada: ${token}`
      );
    }

    return dependency;
  }
}