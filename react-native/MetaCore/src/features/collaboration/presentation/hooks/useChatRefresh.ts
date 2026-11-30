import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useState } from 'react';
import { useCollaboration } from '../context/CollaborationContext';
import type { ProjectMember } from '../../domain/entities/ProjectMember';

/** Refresh only while the corresponding chat screen is focused. */
export function useChatRefresh(projectId: string, roomId?: string, projectName?: string, projectMembers?: ProjectMember[]) {
  const { demo, refresh } = useCollaboration();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useFocusEffect(useCallback(() => {
    let active = true;
    let running = false;
    async function load() {
      if (running) return;
      running = true;
      try {
        const result = await refresh(projectId, roomId, projectName, projectMembers);
        if (active) {
          setError(result.ok ? '' : result.message);
          setLoading(false);
        }
      } finally {
        running = false;
      }
    }

    void load();
    const timer = demo ? undefined : setInterval(() => { void load(); }, 5000);
    return () => {
      active = false;
      if (timer !== undefined) clearInterval(timer);
    };
  }, [demo, refresh, projectId, roomId, projectName, projectMembers]));

  return { loading, error };
}
