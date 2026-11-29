import AsyncStorage from '@react-native-async-storage/async-storage';

import type { ChatMessage } from '../../domain/entities/ChatMessage';
import type { ChatRoom } from '../../domain/entities/ChatRoom';
import type { ChatData } from '../../domain/repositories/ChatRepository';

const LEGACY_STORAGE_KEY = '@metacore/demo-chats-v1';
const USER_STORAGE_PREFIX = '@metacore/local-chats-v2';

// Sin usuario, conserva el almacenamiento antiguo hasta actualizar el repositorio.
function storageKey(userId?: string): string {
  if (userId === undefined) return LEGACY_STORAGE_KEY;
  const id = userId.trim();
  if (!id) throw new Error('Se necesita un usuario para guardar sus chats.');
  return `${USER_STORAGE_PREFIX}/${encodeURIComponent(id)}`;
}

// Los proyectos y usuarios reales tienen identificadores numéricos en Roble.
function belongsToRealProject(room: ChatRoom): boolean {
  const numericId = /^[1-9]\d*$/;
  return !room.id.startsWith('demo-')
    && numericId.test(room.projectId)
    && numericId.test(room.createdBy)
    && room.members.length > 0
    && room.members.every(id => numericId.test(id));
}

function validRoom(value: unknown): value is ChatRoom {
  if (typeof value !== 'object' || !value) return false;

  const r = value as Partial<ChatRoom>;

  return typeof r.id === 'string'
    && typeof r.projectId === 'string'
    && (r.type === 'group' || r.type === 'private')
    && typeof r.name === 'string'
    && Array.isArray(r.members)
    && r.members.every(id => typeof id === 'string')
    && typeof r.createdBy === 'string'
    && typeof r.createdAt === 'string';
}

function validMessage(value: unknown): value is ChatMessage {
  if (typeof value !== 'object' || !value) return false;

  const m = value as Partial<ChatMessage>;

  return typeof m.id === 'string'
    && typeof m.roomId === 'string'
    && typeof m.senderId === 'string'
    && typeof m.text === 'string'
    && typeof m.sentAt === 'string';
}

export class ChatLocalDataSource {
  async readChats(userId?: string): Promise<Partial<ChatData> | null> {
    const raw = await AsyncStorage.getItem(storageKey(userId));

    if (!raw) return null;

    let data: unknown;
    try {
      data = JSON.parse(raw);
    } catch {
      return null;
    }

    if (typeof data !== 'object' || !data) return null;

    const saved = data as {
      rooms?: unknown;
      messages?: unknown;
    };

    const ownerId = userId?.trim();
    const rooms = Array.isArray(saved.rooms)
      ? saved.rooms.filter(validRoom).filter(room =>
          belongsToRealProject(room) &&
          (!ownerId || room.members.includes(ownerId))
        )
      : [];
    const roomIds = new Set(rooms.map(room => room.id));
    const messages = Array.isArray(saved.messages)
      ? saved.messages.filter(validMessage).filter(message => roomIds.has(message.roomId))
      : [];

    return { rooms, messages };
  }

  async writeChats(data: ChatData, userId?: string): Promise<void> {
    const ownerId = userId?.trim();
    const rooms = ownerId
      ? data.rooms.filter(room =>
          belongsToRealProject(room) && room.members.includes(ownerId)
        )
      : data.rooms;
    const roomIds = new Set(rooms.map(room => room.id));
    const messages = data.messages.filter(message => roomIds.has(message.roomId));

    await AsyncStorage.setItem(
      storageKey(userId),
      JSON.stringify({ rooms, messages })
    );
  }
}
