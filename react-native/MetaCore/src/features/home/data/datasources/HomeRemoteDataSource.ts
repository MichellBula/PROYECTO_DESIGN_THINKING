import type { RobleApiClient } from 'roble-client';

import { RobleConfig } from '@/core/roble/robleConfig';

import {
  mapHomeFeed,
  toId,
} from '../models/homeMappers';

import type {
  HomeFeed,
  LikeResult,
} from '../../domain/repositories/HomeRepository';

export class HomeRemoteDataSource {

  constructor(
    private readonly roble: RobleApiClient
  ) {}

  // Verificar la sesión de Roble
  private async requireSession(): Promise<void> {

    if (!RobleConfig.contractId) {
      throw new Error(
        'Configura EXPO_PUBLIC_ROBLE_CONTRACT_ID en tu archivo .env.'
      );
    }

    if (!this.roble.isLoggedIn) {
      await this.roble.restoreSession();
    }

    if (!this.roble.isLoggedIn) {
      throw new Error(
        'Necesitas iniciar sesión en Roble para cargar el Home.'
      );
    }
  }

  // Obtener el perfil del usuario autenticado
  async getCurrentProfile(): Promise<{
    id: number;
    name: string;
  }> {

    await this.requireSession();

    const authUser = await this.roble.currentUser();

    const users = await this.roble.read(
      'usuario',
      {
        id_autenticador: authUser.userId,
      }
    );

    const profile = users[0];

    const id = toId(profile?.id_usuario);

    if (id === null) {
      throw new Error(
        'El usuario autenticado no tiene un perfil válido.'
      );
    }

    return {
      id,
      name: String(
        profile.nombre_usuario ??
        authUser.name ??
        'Usuario'
      ),
    };
  }

  // Obtener la información del menú principal
  async getHomeFeed(): Promise<HomeFeed> {

    const profile = await this.getCurrentProfile();

    const [
      projects,
      categories,
      users,
      memberships,
      publications,
      comments,
      likes,
      events,
    ] = await Promise.all([

      this.roble.read('proyecto'),

      this.roble.read('categoria'),

      this.roble.read('usuario'),

      this.roble.read('integrantes', {
        id_usuario: profile.id,
      }),

      this.roble.read('publicacion'),

      this.roble.read('comentario'),

      this.roble.read('publicacion_likes'),

      this.roble.read('evento'),

    ]);

    return mapHomeFeed({
      userId: profile.id,
      userName: profile.name,
      projects,
      categories,
      users,
      memberships,
      publications,
      comments,
      likes,
      events,
    });
  }

  // Agregar o quitar un me gusta
  async setLike(
    postId: string,
    shouldLike: boolean
  ): Promise<LikeResult> {

    const idPublicacion = toId(postId);

    if (idPublicacion === null) {
      throw new Error(
        'La publicación no tiene un ID válido.'
      );
    }

    const profile = await this.getCurrentProfile();

    const existing = await this.roble.read(
      'publicacion_likes',
      {
        id_publicacion: idPublicacion,
        id_usuario: profile.id,
      }
    );

    // AGREGAR LIKE

    if (shouldLike && existing.length === 0) {

      for (let attempt = 0; attempt < 5; attempt++) {

        const allLikes = await this.roble.read(
          'publicacion_likes'
        );

        const newId = allLikes.reduce(
          (max, row) =>
            Math.max(
              max,
              toId(row.id_publicacion_likes) ?? 0
            ),
          0
        ) + 1;

        try {

          await this.roble.create(
            'publicacion_likes',
            {
              id_publicacion_likes: newId,
              id_publicacion: idPublicacion,
              id_usuario: profile.id,
            }
          );

          break;

        } catch (error) {

          const taken = await this.roble.read(
            'publicacion_likes',
            {
              id_publicacion_likes: newId,
            }
          );

          if (
            taken.length === 0 ||
            attempt === 4
          ) {
            throw error;
          }
        }
      }
    }

    // ELIMINAR LIKE

    else if (!shouldLike) {

      for (const like of existing) {

        const robleId = like._id;

        if (
          typeof robleId !== 'string' ||
          !robleId
        ) {
          throw new Error(
            'No fue posible identificar el like.'
          );
        }

        await this.roble.delete(
          'publicacion_likes',
          robleId
        );
      }
    }

    // CONSULTAR EL RESULTADO ACTUALIZADO

    const allPostLikes = await this.roble.read(
      'publicacion_likes',
      {
        id_publicacion: idPublicacion,
      }
    );

    return {
      likes: allPostLikes.length,

      likedByMe: allPostLikes.some(
        like =>
          toId(like.id_usuario) === profile.id
      ),
    };
  }
}