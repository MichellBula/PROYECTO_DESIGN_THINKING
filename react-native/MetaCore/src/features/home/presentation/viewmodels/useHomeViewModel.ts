import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useRef, useState } from 'react';

import { useDI } from '@/core/di/DIProvider';
import { TOKENS } from '@/core/di/tokens';

import type { HomeEvent } from '../../domain/entities/HomeEvent';
import type { HomePost } from '../../domain/entities/HomePost';

function errorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : 'Ocurrió un error al consultar Roble.';
}

export function useHomeViewModel() {

  const repository = useDI().resolve(TOKENS.HomeRepository);

  const [userName, setUserName] = useState('Usuario');
  const [events, setEvents] = useState<HomeEvent[]>([]);
  const [posts, setPosts] = useState<HomePost[]>([]);

  const [showAllEvents, setShowAllEvents] = useState(false);
  const [loading, setLoading] = useState(true);

  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const requestNumber = useRef(0);
  const pendingLikes = useRef(new Set<string>());
  const pendingComments = useRef(new Set<string>());

  // Cargar publicaciones y eventos desde Roble
  const refresh = useCallback(async () => {

    const request = ++requestNumber.current;

    setLoading(true);
    setError(null);
    setActionError(null);

    try {

      const result = await repository.getHomeFeed();

      if (request !== requestNumber.current) return;

      setUserName(result.userName);
      setEvents(result.events);
      setPosts(result.posts);

    } catch (caught) {

      if (request !== requestNumber.current) return;

      setError(errorMessage(caught));
      setEvents([]);
      setPosts([]);

    } finally {

      if (request === requestNumber.current) {
        setLoading(false);
      }
    }

  }, [repository]);

  // Recargar cuando el usuario regresa al Home
  useFocusEffect(
    useCallback(() => {

      void refresh();

      return () => {
        requestNumber.current += 1;
      };

    }, [refresh])
  );

  // Mostrar todos los eventos o solamente tres
  function toggleEvents() {
    setShowAllEvents(current => !current);
  }

  // Agregar o quitar un me gusta
  async function toggleLike(postId: string): Promise<void> {

    if (pendingLikes.current.has(postId)) return;

    const post = posts.find(item => item.id === postId);

    if (!post) return;

    pendingLikes.current.add(postId);
    setActionError(null);

    try {

      const result = await repository.setLike(
        postId,
        !post.likedByMe
      );

      setPosts(current =>
        current.map(item =>
          item.id === postId
            ? { ...item, ...result }
            : item
        )
      );

    } catch (caught) {

      setActionError(
        `No se pudo actualizar el me gusta: ${errorMessage(caught)}`
      );

    } finally {

      pendingLikes.current.delete(postId);

    }
  }

  // Guardar un comentario en Roble
  async function addComment(
    postId: string,
    text: string
  ): Promise<boolean> {

    const message = text.trim();

    if (
      !message ||
      pendingComments.current.has(postId)
    ) {
      return false;
    }

    pendingComments.current.add(postId);
    setActionError(null);

    try {

      const comment = await repository.addComment(
        postId,
        message
      );

      setPosts(current =>
        current.map(post =>
          post.id === postId
            ? {
                ...post,
                comments: [...post.comments, comment],
              }
            : post
        )
      );

      return true;

    } catch (caught) {

      setActionError(
        `No se pudo publicar el comentario: ${errorMessage(caught)}`
      );

      return false;

    } finally {

      pendingComments.current.delete(postId);

    }
  }

  return {
    userName,
    showAllEvents,
    visibleEvents: showAllEvents
      ? events
      : events.slice(0, 3),
    posts,
    loading,
    error,
    actionError,
    refresh,
    toggleEvents,
    toggleLike,
    addComment,
  };
}