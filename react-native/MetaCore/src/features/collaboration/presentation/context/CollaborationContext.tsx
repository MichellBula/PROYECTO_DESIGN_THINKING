import { useAuth } from '@/features/auth/presentation/hooks/useAuth';
import type { BoardRepository } from '@/features/board/domain/repositories/BoardRepository';
import type { MisProyectosRepository } from '@/features/projects/domain/repositories/MisProyectosRepository';
import { createContext, useCallback, useContext, useLayoutEffect, useRef, useState, type PropsWithChildren } from 'react';

import type { ChatMessage } from '../../domain/entities/ChatMessage';
import type { ChatRoom } from '../../domain/entities/ChatRoom';
import type { ProjectMember } from '../../domain/entities/ProjectMember';
import type { ChatRepository } from '../../domain/repositories/ChatRepository';
import { validateGroupMembers } from '../../domain/services/ChatRules';
import { ChatLocalDataSource } from '../../data/datasources/ChatLocalDataSource';

export type { ChatMessage } from '../../domain/entities/ChatMessage';
export type { ChatRoom } from '../../domain/entities/ChatRoom';

type Project = { id: string; name: string; leaderId: string; members: ProjectMember[] };
type Result<T extends object = object> = ({ ok: true } & T) | { ok: false; message: string };
type Props = PropsWithChildren<{
  demo?: boolean;
  chatRepository: ChatRepository;
  boardRepository: BoardRepository;
  projectRepository: MisProyectosRepository;
}>;

function describe(error: unknown): string {
  return error instanceof Error ? error.message : 'No se pudo completar la operación de chat.';
}

const CollaborationContext = createContext<ReturnType<typeof useChatState> | null>(null);

export function CollaborationProvider(props: Props) {
  const { usuarioAutenticado, perfilUsuario } = useAuth();
  const profile = perfilUsuario?.idAutenticador === usuarioAutenticado?.userId ? perfilUsuario : null;
  const currentUser = {
    id: usuarioAutenticado && profile ? String(profile.idUsuario) : props.demo ? 'demo-user' : '',
    name: profile?.nombreUsuario ?? usuarioAutenticado?.name ?? 'Tú',
  };
  return <SessionChats key={JSON.stringify([usuarioAutenticado?.userId, currentUser.id])}
    {...props} currentUser={currentUser} />;
}

function SessionChats({ children, ...props }: Props & { currentUser: { id: string; name: string } }) {
  const [local] = useState(() => props.demo ? new ChatLocalDataSource(props.currentUser) : null);
  const value = useChatState({
    ...props,
    chatRepository: local ?? props.chatRepository,
    boardRepository: local ?? props.boardRepository,
    local,
  });
  return <CollaborationContext.Provider value={value}>{children}</CollaborationContext.Provider>;
}

function useChatState({ chatRepository, boardRepository, projectRepository, currentUser, local }: Omit<Props, 'children'> & {
  currentUser: { id: string; name: string };
  local: ChatLocalDataSource | null;
}) {
  const userId = currentUser.id;
  const [projects, setProjects] = useState<Project[]>([]);
  const [rooms, setRooms] = useState<ChatRoom[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [participants, setParticipants] = useState<Record<string, ProjectMember[]>>({});
  const [pending, setPending] = useState(false);
  const active = useRef(false);
  const busy = useRef(false);
  const revision = useRef(0);
  const reads = useRef(new Map<string, symbol>());
  const messageTokens = useRef(new Map<string, string>());
  const messageProjects = useRef(new Map<string, string>());

  useLayoutEffect(() => {
    active.current = true;
    return () => { active.current = false; };
  }, []);

  // Discard a read if a newer read or a mutation superseded it.
  const refresh = useCallback(async (projectId: string, roomId?: string, projectName?: string, projectMembers?: ProjectMember[]): Promise<Result> => {
    if (!userId) return { ok: false, message: 'Inicia sesión para usar los chats.' };
    if (busy.current) return { ok: true };
    const key = projectId;
    const request = Symbol();
    reads.current.set(key, request);
    const version = revision.current;
    const valid = () => active.current && revision.current === version && reads.current.get(key) === request;
    const replaceProject = (project?: Project) => setProjects(items => [
      ...items.filter(item => item.id !== projectId), ...(project ? [project] : []),
    ]);
    let projectLoaded = false;
    try {
      const project = local
        ? local.project(projectId, projectName, projectMembers)
        : await loadRemoteProject(projectRepository, projectId);
      if (!project.members.some(member => member.id === userId)) {
        throw new Error('No perteneces a este proyecto.');
      }
      if (!valid()) return { ok: true };
      projectLoaded = true;
      replaceProject(project);
      const visible = (await chatRepository.listRooms(projectId))
        .filter(room => room.members.includes(userId));
      if (!valid()) return { ok: true };
      const visibleIds = new Set(visible.map(room => room.id));
      setRooms(items => [...items.filter(item => item.projectId !== projectId), ...visible]);
      setMessages(items => items.filter(message => !messageProjects.current.has(message.roomId) ||
        messageProjects.current.get(message.roomId) !== projectId || visibleIds.has(message.roomId)));
      if (roomId) {
        if (!visibleIds.has(roomId)) throw new Error('No tienes acceso a esta conversación.');
        const [history, members] = await Promise.all([
          chatRepository.listMessages(roomId),
          chatRepository.listParticipants(roomId),
        ]);
        if (valid()) {
          messageProjects.current.set(roomId, projectId);
          setMessages(items => [...items.filter(item => item.roomId !== roomId), ...history]);
          setParticipants(items => ({ ...items, [roomId]: members }));
        }
      }
      return { ok: true };
    } catch (error) {
      if (!valid()) return { ok: true };
      if (!projectLoaded) replaceProject();
      setMessages(items => items.filter(item => messageProjects.current.get(item.roomId) !== projectId));
      setRooms(items => items.filter(item => item.projectId !== projectId));
      return { ok: false, message: describe(error) };
    } finally {
      if (reads.current.get(key) === request) reads.current.delete(key);
    }
  }, [chatRepository, local, projectRepository, userId]);

  const membersFor = (projectId: string) => projects.find(project => project.id === projectId)?.members ?? [];
  const canAccessProject = (projectId: string) => membersFor(projectId).some(member => member.id === userId);
  const visibleRooms = (projectId: string) => rooms.filter(room =>
    room.projectId === projectId && room.members.includes(userId) && canAccessProject(projectId));

  async function mutate<T extends object>(operation: () => Promise<T>): Promise<Result<T>> {
    if (!userId || !active.current) return { ok: false, message: 'Inicia sesión para usar los chats.' };
    if (busy.current) return { ok: false, message: 'Hay una operación de chat en curso.' };
    busy.current = true;
    revision.current++;
    setPending(true);
    try {
      const result = await operation();
      return active.current ? { ok: true, ...result } : { ok: false, message: 'La sesión cambió.' };
    } catch (error) {
      return { ok: false, message: describe(error) };
    } finally {
      busy.current = false;
      if (active.current) setPending(false);
    }
  }

  function saveRoom(room: ChatRoom) {
    if (!room.members.includes(userId)) throw new Error('Roble no confirmó tu membresía.');
    if (active.current) setRooms(items => [...items.filter(item => item.id !== room.id), room]);
    return { roomId: room.id };
  }

  function groupMembers(projectId: string, name: string, selected: string[]) {
    if (projects.find(project => project.id === projectId)?.leaderId !== userId) {
      throw new Error('Solo el líder del proyecto puede administrar grupos.');
    }
    if (name.trim().length < 3 || name.trim().length > 60) {
      throw new Error('El nombre debe tener entre 3 y 60 caracteres.');
    }
    const result = validateGroupMembers(userId, membersFor(projectId).map(member => member.id), selected);
    if (!result.ok) throw new Error(result.message);
    return result.memberIds;
  }

  function group(roomId: string) {
    const room = rooms.find(item => item.id === roomId && item.type === 'group');
    if (!room) throw new Error('Grupo no encontrado.');
    return room;
  }

  return {
    demo: !!local, boardRepository,
    projects, currentUser, rooms, messages, participants, refresh, pending, membersFor, canAccessProject, visibleRooms,
    startPrivateChat: (projectId: string, memberId: string) => mutate(async () => {
      if (!canAccessProject(projectId) || memberId === userId ||
        !membersFor(projectId).some(member => member.id === memberId)) {
        throw new Error('Selecciona otro integrante del proyecto.');
      }
      return saveRoom(await chatRepository.openPrivate(projectId, memberId));
    }),
    createGroup: (projectId: string, name: string, selected: string[]) => mutate(async () =>
      saveRoom(await chatRepository.createGroup(projectId, name.trim(), groupMembers(projectId, name, selected)))),
    updateGroup: (roomId: string, name: string, selected: string[]) => mutate(async () => {
      const room = group(roomId);
      return saveRoom(await chatRepository.updateGroup(roomId, name.trim(), groupMembers(room.projectId, name, selected)));
    }),
    deleteGroup: (roomId: string) => mutate(async () => {
      const room = group(roomId);
      if (projects.find(project => project.id === room.projectId)?.leaderId !== userId) {
        throw new Error('Solo el líder del proyecto puede eliminar grupos.');
      }
      await chatRepository.deactivateGroup(roomId);
      if (active.current) {
        setRooms(items => items.filter(item => item.id !== roomId));
        setMessages(items => items.filter(item => item.roomId !== roomId));
        void boardRepository.removeBoard(room.projectId, roomId).catch(error =>
          console.warn('No se pudo limpiar la copia local del tablero.', error));
      }
      return {};
    }),
    sendMessage: (roomId: string, draft: string) => mutate(async () => {
      const room = rooms.find(item => item.id === roomId);
      if (!room || !visibleRooms(room.projectId).some(item => item.id === roomId)) {
        throw new Error('No tienes acceso a esta conversación.');
      }
      const content = draft.trim();
      if (!content || content.length > 1000) throw new Error('El mensaje debe tener entre 1 y 1000 caracteres.');
      // Retain the server token when delivery is uncertain so a retry confirms the same message.
      const key = JSON.stringify([roomId, content]);
      const token = messageTokens.current.get(key) ?? await chatRepository.prepareMessage(roomId, content);
      if (!active.current) throw new Error('La sesión cambió.');
      messageTokens.current.set(key, token);
      const message = await chatRepository.sendMessage(roomId, token);
      if (message.senderId !== userId || message.text !== content) throw new Error('Roble devolvió un mensaje inválido.');
      messageTokens.current.delete(key);
      if (active.current) {
        messageProjects.current.set(roomId, room.projectId);
        setMessages(items => [...items.filter(item => item.id !== message.id), message]);
        setRooms(items => items.map(item => item.id === roomId ? { ...item, lastMessage: message.text } : item));
      }
      return {};
    }),
  };
}

async function loadRemoteProject(repository: MisProyectosRepository, projectId: string): Promise<Project> {
  const numericId = Number(projectId);
  if (!Number.isSafeInteger(numericId) || numericId <= 0 || String(numericId) !== projectId) {
    throw new Error('Identificador de proyecto inválido.');
  }
  const remote = await repository.obtenerProyecto(numericId);
  return {
    id: projectId, name: remote.nombre, leaderId: String(remote.idCreador),
    members: remote.integrantes.map(member => ({
      id: String(member.idUsuario), name: member.nombre, role: member.rol,
    })),
  };
}

export function useCollaboration() {
  const context = useContext(CollaborationContext);
  if (!context) throw new Error('CollaborationProvider debe envolver las pantallas de chats.');
  return context;
}
