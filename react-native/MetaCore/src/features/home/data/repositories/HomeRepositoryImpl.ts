
import type { ComentarioRepository } from '@/features/comentario/domain/repositories/ComentarioRepository';

import type { PostComment } from '../../domain/entities/PostComment';

import type { HomeRepository } from '../../domain/repositories/HomeRepository';

import { HomeRemoteDataSource } from '../datasources/HomeRemoteDataSource';

import { toId } from '../models/homeMappers';
import { Comentario } from '@/features/comentario/domain/entities/comentario';

export class HomeRepositoryImpl implements HomeRepository {

  constructor(
    private readonly source: HomeRemoteDataSource,
    private readonly comments: ComentarioRepository
  ) {}

  // Obtener publicaciones y eventos
  getHomeFeed() {
    return this.source.getHomeFeed();
  }

  // Agregar o quitar un me gusta
  setLike(postId: string, shouldLike: boolean) {
    return this.source.setLike(postId, shouldLike);
  }

  // Publicar un comentario en Roble
  async addComment(
    postId: string,
    text: string
  ): Promise<PostComment> {

    const message = text.trim();
    const idPublicacion = toId(postId);

    if (!message || idPublicacion === null) {
      throw new Error(
        'El comentario o el identificador de la publicación no es válido.'
      );
    }

    const profile = await this.source.getCurrentProfile();

    const saved = await this.comments.createComentario(
      new Comentario(
        idPublicacion,
        profile.id,
        message,
        new Date()
      )
    );

    return {
      id: String(saved.id_comentario ?? saved._id),
      author: profile.name,
      text: message,
    };
  }
}
