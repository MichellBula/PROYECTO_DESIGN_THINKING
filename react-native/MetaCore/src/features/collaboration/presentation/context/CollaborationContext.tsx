import { RobleClient } from '@/core/roble/RobleClient';
import { useAuth } from '@/features/auth/presentation/hooks/useAuth';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PropsWithChildren,
} from 'react';

import type { BoardRepository } from '@/features/board/domain/repositories/BoardRepository';

import type { ChatMessage } from '../../domain/entities/ChatMessage';
import type { ChatRoom } from '../../domain/entities/ChatRoom';
import type { ProjectMember } from '../../domain/entities/ProjectMember';
import type { ChatRepository } from '../../domain/repositories/ChatRepository';

import { validateGroupMembers } from '../../domain/services/ChatRules';

import {
  ChatProjectRemoteDataSource,
  type ChatProjectData,
} from '../../data/datasources/ChatProjectRemoteDataSource';

export type { ChatMessage } from '../../domain/entities/ChatMessage';
export type { ChatRoom } from '../../domain/entities/ChatRoom';

type Result =
  | { ok: true; roomId: string }
  | { ok: false; message: string };

type DeleteResult =
  | { ok: true }
  | { ok: false; message: string };

type CollaborationValue = {
  rooms: ChatRoom[];
  messages: ChatMessage[];

  projectFor: (projectId: string) => ChatProjectData | null;
  loadProject: (projectId: string) => Promise<void>;

  membersFor: (projectId: string) => ProjectMember[];

  canAccessProject: (projectId: string) => boolean;

  visibleRooms: (projectId: string) => ChatRoom[];

  startPrivateChat: (
    projectId: string,
    memberId: string
  ) => Result;

  createGroup: (
    projectId: string,
    name: string,
    selectedIds: string[]
  ) => Result;

  updateGroup: (
    roomId: string,
    name: string,
    selectedIds: string[]
  ) => Result;

  deleteGroup: (roomId: string) => DeleteResult;

  sendMessage: (
    roomId: string,
    text: string
  ) => DeleteResult;
};

type Props = PropsWithChildren<{
  chatRepository: ChatRepository;
  boardRepository: BoardRepository;
}>;

const CollaborationContext =
  createContext<CollaborationValue | null>(null);

const EMPTY_ROOMS: ChatRoom[] = [];
const EMPTY_MESSAGES: ChatMessage[] = [];

function newId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function CollaborationProvider({
  children,
  chatRepository,
  boardRepository,
}: Props) {
  const { idUsuario } = useAuth();
  const currentUserId = idUsuario === null ? '' : String(idUsuario);

  const projectDataSource = useMemo(
    () => new ChatProjectRemoteDataSource(RobleClient.instance),
    []
  );

  const [projects, setProjects] = useState<{
    userId: string;
    items: Record<string, ChatProjectData>;
  }>({ userId: '', items: {} });

  const [rooms, setRooms] =
    useState<ChatRoom[]>([]);

  const [messages, setMessages] =
    useState<ChatMessage[]>([]);

  const roomsRef = useRef(rooms);
  const [loadedUserId, setLoadedUserId] = useState<string | null>(null);
  const currentUserRef = useRef(currentUserId);
  const writeQueue = useRef<Promise<void>>(Promise.resolve());
  currentUserRef.current = currentUserId;

  const chatsReady = !!currentUserId && loadedUserId === currentUserId;
  const visibleMessages = chatsReady ? messages : EMPTY_MESSAGES;
  const visibleRoomList = chatsReady ? rooms : EMPTY_ROOMS;

  function setRoomsSafe(next: ChatRoom[]) {
    roomsRef.current = next;
    setRooms(next);
  }

  // Consultar los datos reales del proyecto antes de usar el chat.
  const loadProject = useCallback(async (projectId: string) => {
    if (!currentUserId) {
      throw new Error('Debes iniciar sesión para acceder al chat.');
    }

    const project = await projectDataSource.getProject(projectId);
    if (currentUserRef.current !== currentUserId) {
      throw new Error('La sesión cambió. Vuelve a cargar el proyecto.');
    }

    setProjects(current => ({
      userId: currentUserId,
      items: {
        ...(current.userId === currentUserId ? current.items : {}),
        [projectId]: project,
      },
    }));
  }, [projectDataSource, currentUserId]);

  // Al cambiar de cuenta se descartan los proyectos en memoria.
  useEffect(() => {
    setProjects({ userId: currentUserId, items: {} });
  }, [currentUserId]);

  // Recupera solo los chats de la cuenta activa.
  useEffect(() => {
    let active = true;
    setLoadedUserId(null);
    setRoomsSafe([]);
    setMessages([]);

    if (!currentUserId) {
      return () => { active = false; };
    }

    void (async () => {
      try {
        let saved = await chatRepository.readChats(currentUserId);

        // Migra chats antiguos únicamente si este usuario era integrante.
        if (!saved) {
          const legacy = await chatRepository.readChats();
          const oldRooms = legacy?.rooms?.filter(room =>
            room.members.includes(currentUserId)
          ) ?? [];

          if (oldRooms.length) {
            const ids = new Set(oldRooms.map(room => room.id));
            const oldMessages = legacy?.messages?.filter(message =>
              ids.has(message.roomId)
            ) ?? [];
            saved = { rooms: oldRooms, messages: oldMessages };
            await chatRepository.writeChats(
              { rooms: oldRooms, messages: oldMessages },
              currentUserId
            );
          }
        }

        if (!active || currentUserRef.current !== currentUserId) return;
        setRoomsSafe(saved?.rooms ?? []);
        setMessages(saved?.messages ?? []);
        setLoadedUserId(currentUserId);
      } catch (error) {
        if (active) console.warn('No se pudieron recuperar los chats:', error);
      }
    })();

    return () => { active = false; };
  }, [chatRepository, currentUserId]);

  // Serializa las escrituras para evitar que una versión antigua sobrescriba otra.
  useEffect(() => {
    if (!chatsReady) return;

    const snapshot = { rooms, messages };
    writeQueue.current = writeQueue.current
      .catch(() => undefined)
      .then(() => chatRepository.writeChats(snapshot, currentUserId));

    void writeQueue.current.catch(error =>
      console.warn('No se pudieron guardar los chats:', error)
    );
  }, [rooms, messages, chatsReady, currentUserId, chatRepository]);

  // ======================================================
  // INTEGRANTES Y PERMISOS
  // ======================================================

  function projectFor(projectId: string): ChatProjectData | null {
    return projects.userId === currentUserId
      ? projects.items[projectId] ?? null
      : null;
  }

  function membersFor(projectId: string): ProjectMember[] {
    return projectFor(projectId)?.members ?? [];
  }

  function canAccessProject(projectId: string): boolean {
    return !!currentUserId && membersFor(projectId).some(
      member => member.id === currentUserId
    );
  }

  function visibleRooms(projectId: string): ChatRoom[] {
    if (!chatsReady || !canAccessProject(projectId)) return [];

    return visibleRoomList.filter(
      room =>
        room.projectId === projectId &&
        room.members.includes(currentUserId)
    );
  }

  // ======================================================
  // CHAT PRIVADO
  // ======================================================

  function startPrivateChat(
    projectId: string,
    memberId: string
  ): Result {
    if (!chatsReady) {
      return { ok: false, message: 'Espera a que carguen tus conversaciones.' };
    }

    const members = membersFor(projectId);

    if (!members.some(m => m.id === currentUserId)) {
      return {
        ok: false,
        message: 'No perteneces a este proyecto.',
      };
    }

    if (
      memberId === currentUserId ||
      !members.some(m => m.id === memberId)
    ) {
      return {
        ok: false,
        message: 'Selecciona otro integrante del proyecto.',
      };
    }

    const existing = roomsRef.current.find(
      room =>
        room.projectId === projectId &&
        room.type === 'private' &&
        room.members.length === 2 &&
        room.members.includes(memberId) &&
        room.members.includes(currentUserId)
    );

    if (existing) {
      return {
        ok: true,
        roomId: existing.id,
      };
    }

    const person = members.find(
      m => m.id === memberId
    )!;

    const room: ChatRoom = {
      id: newId('private'),
      projectId,
      type: 'private',
      name: person.name,
      members: [currentUserId, memberId],
      createdBy: currentUserId,
      createdAt: new Date().toISOString(),
    };

    setRoomsSafe([...roomsRef.current, room]);

    return {
      ok: true,
      roomId: room.id,
    };
  }

  // ======================================================
  // VALIDAR GRUPO
  // ======================================================

  function validateGroup(
    projectId: string,
    name: string,
    selectedIds: string[]
  ):
    | { ok: true; members: string[] }
    | { ok: false; message: string } {

    if (!chatsReady) {
      return { ok: false, message: 'Espera a que carguen tus conversaciones.' };
    }

    const project = projectFor(projectId);

    if (!project) {
      return {
        ok: false,
        message: 'Proyecto no encontrado.',
      };
    }

    if (project.leaderId !== currentUserId) {
      return {
        ok: false,
        message:
          'Solo el líder del proyecto puede administrar grupos.',
      };
    }

    if (
      name.trim().length < 3 ||
      name.trim().length > 60
    ) {
      return {
        ok: false,
        message:
          'El nombre debe tener entre 3 y 60 caracteres.',
      };
    }

    const validated = validateGroupMembers(
      project.leaderId,
      membersFor(projectId).map(member => member.id),
      selectedIds
    );

    if (!validated.ok) return validated;

    return {
      ok: true,
      members: validated.memberIds,
    };
  }

  // ======================================================
  // CREAR GRUPO
  // ======================================================

  function createGroup(
    projectId: string,
    name: string,
    selectedIds: string[]
  ): Result {
    const validated = validateGroup(
      projectId,
      name,
      selectedIds
    );

    if (!validated.ok) return validated;

    const room: ChatRoom = {
      id: newId('group'),
      projectId,
      type: 'group',
      name: name.trim(),
      members: validated.members,
      createdBy: currentUserId,
      createdAt: new Date().toISOString(),
    };

    setRoomsSafe([...roomsRef.current, room]);

    return {
      ok: true,
      roomId: room.id,
    };
  }

  // ======================================================
  // EDITAR GRUPO
  // ======================================================

  function updateGroup(
    roomId: string,
    name: string,
    selectedIds: string[]
  ): Result {
    const room = roomsRef.current.find(
      item => item.id === roomId
    );

    if (!room || room.type !== 'group') {
      return {
        ok: false,
        message: 'Grupo no encontrado.',
      };
    }

    const validated = validateGroup(
      room.projectId,
      name,
      selectedIds
    );

    if (!validated.ok) return validated;

    setRoomsSafe(
      roomsRef.current.map(item =>
        item.id !== roomId
          ? item
          : {
              ...item,
              name: name.trim(),
              members: validated.members,
            }
      )
    );

    return {
      ok: true,
      roomId,
    };
  }

  // ======================================================
  // ELIMINAR GRUPO
  // ======================================================

  function deleteGroup(roomId: string): DeleteResult {
    if (!chatsReady) {
      return { ok: false, message: 'Espera a que carguen tus conversaciones.' };
    }

    const room = roomsRef.current.find(
      item => item.id === roomId
    );

    const project = room ? projectFor(room.projectId) : null;

    if (
      !room ||
      room.type !== 'group' ||
      project?.leaderId !== currentUserId
    ) {
      return {
        ok: false,
        message: 'Solo el líder puede eliminar este grupo.',
      };
    }

    setRoomsSafe(
      roomsRef.current.filter(
        item => item.id !== roomId
      )
    );

    setMessages(current =>
      current.filter(
        message => message.roomId !== roomId
      )
    );

    void boardRepository
      .removeBoard(room.projectId, room.id)
      .catch(error =>
        console.warn(
          'No se pudo eliminar el tablero del grupo:',
          error
        )
      );

    return { ok: true };
  }

  // ======================================================
  // ENVIAR MENSAJE
  // ======================================================

  function sendMessage(
    roomId: string,
    text: string
  ): DeleteResult {
    if (!chatsReady) {
      return { ok: false, message: 'Espera a que carguen tus conversaciones.' };
    }

    const room = roomsRef.current.find(
      item => item.id === roomId
    );

    if (
      !room ||
      !room.members.includes(currentUserId) ||
      !canAccessProject(room.projectId)
    ) {
      return {
        ok: false,
        message: 'No tienes acceso a esta conversación.',
      };
    }

    const content = text.trim();

    if (!content || content.length > 1000) {
      return {
        ok: false,
        message:
          'El mensaje debe tener entre 1 y 1000 caracteres.',
      };
    }

    setMessages(current => [
      ...current,
      {
        id: newId('message'),
        roomId,
        senderId: currentUserId,
        text: content,
        sentAt: new Date().toISOString(),
      },
    ]);

    return { ok: true };
  }

  // ======================================================
  // CONTEXTO
  // ======================================================

  const value = useMemo<CollaborationValue>(
    () => ({
      rooms: visibleRoomList,
      messages: visibleMessages,
      projectFor,
      loadProject,
      membersFor,
      canAccessProject,
      visibleRooms,
      startPrivateChat,
      createGroup,
      updateGroup,
      deleteGroup,
      sendMessage,
    }),
    [
      visibleRoomList,
      visibleMessages,
      chatsReady,
      projects,
      currentUserId,
      loadProject,
      boardRepository,
    ]
  );

  return (
    <CollaborationContext.Provider value={value}>
      {children}
    </CollaborationContext.Provider>
  );
}

export function useCollaboration() {
  const context = useContext(CollaborationContext);

  if (!context) {
    throw new Error(
      'CollaborationProvider debe envolver las pantallas de chats.'
    );
  }

  return context;
}
