import { useState } from 'react';

import type { HomeEvent } from '../../domain/entities/HomeEvent';
import type { HomePost } from '../../domain/entities/HomePost';

export function useHomeViewModel(
  initialEvents: HomeEvent[],
  initialPosts: HomePost[]
) {
  const [showAllEvents, setShowAllEvents] =
    useState(false);

  const [posts, setPosts] =
    useState<HomePost[]>(initialPosts);

  // Mostrar u ocultar todos los eventos.
  function toggleEvents() {
    setShowAllEvents(current => !current);
  }

  // Agregar o retirar un me gusta.
  function toggleLike(id: string) {
    setPosts(current =>
      current.map(post => {
        if (post.id !== id) return post;

        const likedByMe = !post.likedByMe;

        return {
          ...post,
          likedByMe,
          likes: Math.max(
            0,
            post.likes + (likedByMe ? 1 : -1)
          ),
        };
      })
    );
  }

  // Agregar un comentario a una publicación.
  function addComment(postId: string, text: string) {
    const message = text.trim();

    if (!message) return;

    setPosts(current =>
      current.map(post =>
        post.id === postId
          ? {
              ...post,
              comments: [
                ...post.comments,
                {
                  id: `${postId}-${Date.now()}`,
                  author: 'Tú',
                  text: message,
                },
              ],
            }
          : post
      )
    );
  }

  // Mostrar inicialmente los primeros tres eventos.
  const visibleEvents = showAllEvents
    ? initialEvents
    : initialEvents.slice(0, 3);

  return {
    showAllEvents,
    posts,
    visibleEvents,
    toggleEvents,
    toggleLike,
    addComment,
  };
}