import type { RobleApiClient } from 'roble-client';

import {
  MisProyectosRemoteDataSource,
} from '@/features/projects/data/datasources/MisProyectosRemoteDataSource';

import type {
  ProjectMember,
} from '../../domain/entities/ProjectMember';

// Información del proyecto que necesita el chat.
export type ChatProjectData = {
  id: string;
  name: string;
  leaderId: string;
  members: ProjectMember[];
};

/**
 * Obtiene los proyectos e integrantes reales
 * para utilizarlos dentro del módulo de chat.
 */
export class ChatProjectRemoteDataSource {

  private readonly projects: MisProyectosRemoteDataSource;

  constructor(roble: RobleApiClient) {
    this.projects = new MisProyectosRemoteDataSource(roble);
  }

  // Consultar un proyecto y sus participantes.
  async getProject(
    projectId: string
  ): Promise<ChatProjectData> {

    const id = Number(projectId);

    if (
      !/^[1-9]\d*$/.test(projectId) ||
      !Number.isSafeInteger(id)
    ) {
      throw new Error('El ID del proyecto no es válido.');
    }

    const proyecto = await this.projects.obtenerProyecto(id);

    return {
      id: String(proyecto.idProyecto),

      name: proyecto.nombre,

      leaderId: String(proyecto.idCreador),

      members: proyecto.integrantes.map(integrante => ({
        id: String(integrante.idUsuario),
        name: integrante.nombre,
        role: integrante.rol,
      })),
    };
  }
}