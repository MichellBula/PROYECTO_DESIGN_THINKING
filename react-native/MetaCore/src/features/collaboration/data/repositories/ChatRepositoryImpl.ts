import type {
  ChatData,
  ChatRepository,
} from '../../domain/repositories/ChatRepository';

import type { ChatLocalDataSource } from '../datasources/ChatLocalDataSource';

/** Conecta las operaciones de chat con su almacenamiento local. */
export class ChatRepositoryImpl implements ChatRepository {
  constructor(
    private readonly datasource: ChatLocalDataSource
  ) {}

  readChats(userId?: string): Promise<Partial<ChatData> | null> {
    return this.datasource.readChats(userId);
  }

  writeChats(data: ChatData, userId?: string): Promise<void> {
    return this.datasource.writeChats(data, userId);
  }
}