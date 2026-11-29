import type { HomeEvent } from '../entities/HomeEvent';
import type { HomePost } from '../entities/HomePost';
import type { PostComment } from '../entities/PostComment';

// Datos que necesita mostrar la pantalla de inicio
export type HomeFeed = {
  userName: string;
  events: HomeEvent[];
  posts: HomePost[];
};

// Resultado de actualizar un me gusta
export type LikeResult = {
  likes: number;
  likedByMe: boolean;
};

// Operaciones disponibles para el Home
export interface HomeRepository {

  getHomeFeed(): Promise<HomeFeed>;

  setLike(
    postId: string,
    shouldLike: boolean
  ): Promise<LikeResult>;

  addComment(
    postId: string,
    text: string
  ): Promise<PostComment>;

}