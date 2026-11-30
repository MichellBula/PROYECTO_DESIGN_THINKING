import { useCallback, useEffect, useRef, useState } from 'react';

import {
  MAX_ELEMENTS,
  MAX_HISTORY,
  MAX_TOTAL_POINTS,
  type BoardElement,
} from '../../domain/entities/BoardElement';

import type { BoardRepository } from '../../domain/repositories/BoardRepository';

type History = {
  past: BoardElement[][];
  present: BoardElement[];
  future: BoardElement[][];
};

const initial: History = {
  past: [],
  present: [],
  future: [],
};

export function useBoardViewModel(
  projectId: string,
  roomId: string,
  repository: BoardRepository
) {
  const [history, setHistory] = useState<History>(initial);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState('');
  const [board, setBoard] = useState({ projectId, roomId, repository });

  if (
    board.projectId !== projectId ||
    board.roomId !== roomId ||
    board.repository !== repository
  ) {
    setBoard({ projectId, roomId, repository });
    setHistory(initial);
    setLoaded(false);
    setError('');
  }

  const saveQueue = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    let active = true;

    void repository.readBoard(projectId, roomId)
      .then(items => {
        if (active) {
          setHistory({
            past: [],
            present: items,
            future: [],
          });
        }
      })
      .catch(() => {
        if (active) {
          setError('No fue posible recuperar el tablero guardado.');
        }
      })
      .finally(() => {
        if (active) setLoaded(true);
      });

    return () => {
      active = false;
    };
  }, [projectId, roomId, repository]);

  useEffect(() => {
    if (!loaded) return;

    saveQueue.current = saveQueue.current
      .then(() =>
        repository.writeBoard(
          projectId,
          roomId,
          history.present
        )
      )
      .catch(() =>
        setError('No se pudo guardar el tablero en este dispositivo.')
      );
  }, [history.present, loaded, projectId, roomId, repository]);

  const commit = useCallback((next: BoardElement[]) => {
    const total = next.reduce(
      (sum, item) =>
        sum + (item.type === 'stroke' ? item.points.length : 1),
      0
    );

    if (
      next.length > MAX_ELEMENTS ||
      total > MAX_TOTAL_POINTS
    ) {
      setError(
        'Este tablero de prueba alcanzó el límite local de elementos o puntos.'
      );
      return;
    }

    setHistory(old => {
      if (
        JSON.stringify(next) === JSON.stringify(old.present)
      ) {
        return old;
      }

      return {
        present: next,
        past: [...old.past, old.present].slice(-MAX_HISTORY),
        future: [],
      };
    });
  }, []);

  const undo = useCallback(() => {
    setHistory(old => {
      if (!old.past.length) return old;

      return {
        past: old.past.slice(0, -1),
        present: old.past[old.past.length - 1],
        future: [old.present, ...old.future].slice(0, MAX_HISTORY),
      };
    });
  }, []);

  const redo = useCallback(() => {
    setHistory(old => {
      if (!old.future.length) return old;

      return {
        past: [...old.past, old.present].slice(-MAX_HISTORY),
        present: old.future[0],
        future: old.future.slice(1),
      };
    });
  }, []);

  return {
    elements: history.present,
    commit,
    undo,
    redo,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
    loaded,
    error,
    clearError: () => setError(''),
  };
}
