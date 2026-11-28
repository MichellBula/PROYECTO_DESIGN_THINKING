import { useDemoProjects } from '@/features/projects/presentation/context/ProjectsContext';

import {
  createContext,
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

import { initialMessages, initialRooms } from '../../data/demo-chats';
import { getProjectMembers } from '../../data/demo-members';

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

function newId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function CollaborationProvider({
  children,
  chatRepository,
  boardRepository,
}: Props) {
  const {
    projects,
    applications,
    currentUser,
  } = useDemoProjects();

  const [rooms, setRooms] =
    useState<ChatRoom[]>(initialRooms);

  const [messages, setMessages] =
    useState<ChatMessage[]>(initialMessages);

  const roomsRef = useRef(rooms);
  const [loaded, setLoaded] = useState(false);

  function setRoomsSafe(next: ChatRoom[]) {
    roomsRef.current = next;
    setRooms(next);
  }

  // ======================================================
  // RECUPERAR CONVERSACIONES
  // ======================================================

  useEffect(() => {
    let mounted = true;

    void (async () => {
      try {
        const saved = await chatRepository.readChats();

        if (saved && mounted) {
          if (saved.rooms) {
            setRoomsSafe(saved.rooms);
          }

          if (saved.messages) {
            setMessages(saved.messages);
          }
        }
      } catch (error) {
        console.warn(
          'No se pudieron recuperar los chats:',
          error
        );
      } finally {
        if (mounted) setLoaded(true);
      }
    })();

    return () => {
      mounted = false;
    };
  }, [chatRepository]);

  // ======================================================
  // GUARDAR CONVERSACIONES
  // ======================================================

  useEffect(() => {
    if (!loaded) return;

    void chatRepository
      .writeChats({ rooms, messages })
      .catch(error =>
        console.warn(
          'No se pudieron guardar los chats:',
          error
        )
      );
  }, [rooms, messages, loaded, chatRepository]);

  // ======================================================
  // INTEGRANTES Y PERMISOS
  // ======================================================

  function membersFor(projectId: string): ProjectMember[] {
    const project = projects.find(
      item => item.id === projectId
    );

    if (!project) return [];

    return getProjectMembers(
      project,
      applications,
      currentUser
    );
  }

  function canAccessProject(projectId: string): boolean {
    return membersFor(projectId).some(
      member => member.id === currentUser.id
    );
  }

  function visibleRooms(projectId: string): ChatRoom[] {
    if (!canAccessProject(projectId)) return [];

    return rooms.filter(
      room =>
        room.projectId === projectId &&
        room.members.includes(currentUser.id)
    );
  }

  // ======================================================
  // CHAT PRIVADO
  // ======================================================

  function startPrivateChat(
    projectId: string,
    memberId: string
  ): Result {
    const members = membersFor(projectId);

    if (!members.some(m => m.id === currentUser.id)) {
      return {
        ok: false,
        message: 'No perteneces a este proyecto.',
      };
    }

    if (
      memberId === currentUser.id ||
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
        room.members.includes(currentUser.id)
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
      members: [currentUser.id, memberId],
      createdBy: currentUser.id,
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

    const project = projects.find(
      item => item.id === projectId
    );

    if (!project) {
      return {
        ok: false,
        message: 'Proyecto no encontrado.',
      };
    }

    if (project.leaderId !== currentUser.id) {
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
      createdBy: currentUser.id,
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
    const room = roomsRef.current.find(
      item => item.id === roomId
    );

    const project = projects.find(
      item => item.id === room?.projectId
    );

    if (
      !room ||
      room.type !== 'group' ||
      project?.leaderId !== currentUser.id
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
    const room = roomsRef.current.find(
      item => item.id === roomId
    );

    if (
      !room ||
      !room.members.includes(currentUser.id) ||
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
        senderId: currentUser.id,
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
      rooms,
      messages,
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
      rooms,
      messages,
      projects,
      applications,
      currentUser,
      boardRepository,
    ]
  );

  return (
    <CollaborationContext.Provider value={value}>
      {loaded ? children : null}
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