import type { ChatMessage } from '../entities/ChatMessage';
import type { ChatRoom } from '../entities/ChatRoom';

export type ChatData = {
  rooms: ChatRoom[];
  messages: ChatMessage[];
};

export interface ChatRepository {
  readChats(): Promise<Partial<ChatData> | null>;

  writeChats(data: ChatData): Promise<void>;
}