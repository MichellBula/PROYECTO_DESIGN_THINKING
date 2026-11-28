import type { PostComment } from './PostComment';

export type PostCategory =
  | 'videojuegos'
  | 'bienestar'
  | 'educacion';

export type HomePost = {
  id: string;
  author: string;
  authorInfo: string;
  title: string;
  description: string;
  timeLabel: string;
  category: PostCategory;
  likes: number;
  likedByMe: boolean;
  comments: PostComment[];
};