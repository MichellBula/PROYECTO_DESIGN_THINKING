import type { ChatMessage } from '../entities/ChatMessage';
import type { ChatRoom } from '../entities/ChatRoom';

/** Datos que administra el chat mientras funciona localmente. */
export type ChatData = {
  rooms: ChatRoom[];
  messages: ChatMessage[];
};

/** Contrato del chat, independiente del lugar donde se guardan los datos. */
export interface ChatRepository {
  // userId es opcional temporalmente para no romper los usos actuales.
  readChats(userId?: string): Promise<Partial<ChatData> | null>;

  writeChats(data: ChatData, userId?: string): Promise<void>;
}
