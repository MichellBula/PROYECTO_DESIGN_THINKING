import type {
    ChatData,
    ChatRepository,
} from '../../domain/repositories/ChatRepository';

import type { ChatLocalDataSource } from '../datasources/ChatLocalDataSource';

export class ChatRepositoryImpl implements ChatRepository {
  constructor(
    private readonly datasource: ChatLocalDataSource
  ) {}

  readChats(): Promise<Partial<ChatData> | null> {
    return this.datasource.readChats();
  }

  writeChats(data: ChatData): Promise<void> {
    return this.datasource.writeChats(data);
  }
}