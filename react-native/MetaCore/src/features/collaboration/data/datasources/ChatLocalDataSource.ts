import AsyncStorage from '@react-native-async-storage/async-storage';

import type { ChatMessage } from '../../domain/entities/ChatMessage';
import type { ChatRoom } from '../../domain/entities/ChatRoom';
import type { ChatData } from '../../domain/repositories/ChatRepository';

const STORAGE_KEY = '@metacore/demo-chats-v1';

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
  async readChats(): Promise<Partial<ChatData> | null> {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);

    if (!raw) return null;

    const data: unknown = JSON.parse(raw);

    if (typeof data !== 'object' || !data) return null;

    const saved = data as {
      rooms?: unknown;
      messages?: unknown;
    };

    const result: Partial<ChatData> = {};

    if (
      Array.isArray(saved.rooms) &&
      saved.rooms.every(validRoom)
    ) {
      result.rooms = saved.rooms;
    }

    if (
      Array.isArray(saved.messages) &&
      saved.messages.every(validMessage)
    ) {
      result.messages = saved.messages;
    }

    return result;
  }

  async writeChats(data: ChatData): Promise<void> {
    await AsyncStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(data)
    );
  }
}