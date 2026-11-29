/**
 * Identificadores de las dependencias de MetaCore.
 *
 * Cada identificador permite registrar y recuperar
 * un repositorio o servicio desde el contenedor DI.
 *
 * DI significa Dependency Injection
 * (Inyección de Dependencias).
 */

export const TOKENS = {

  AuthRepository: 'AuthRepository',

  AvanceRepository: 'AvanceRepository',

  ComentarioRepository: 'ComentarioRepository',

  HomeRepository: 'HomeRepository',

  BoardRepository: 'BoardRepository',

  ChatRepository: 'ChatRepository',

  ProjectRepository: 'ProjectRepository',

  UsuarioStatsRepository: 'UsuarioStatsRepository',

  UsuarioStatsService: 'UsuarioStatsService',

} as const;