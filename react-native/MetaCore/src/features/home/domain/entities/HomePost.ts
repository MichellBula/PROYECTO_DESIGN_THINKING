import type { PostComment } from './PostComment';

// Categorías utilizadas para seleccionar los iconos
export type PostCategory =
  | 'videojuegos'
  | 'bienestar'
  | 'educacion'
  | 'general';

// Información de una publicación
export type HomePost = {
  id: string;
  author: string;
  authorInfo: string;
  title: string;
  description: string;
  timeLabel: string;
  category: PostCategory;
  categoryLabel?: string;
  likes: number;
  likedByMe: boolean;
  comments: PostComment[];
};