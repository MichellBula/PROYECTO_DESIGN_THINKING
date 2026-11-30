import type { ChatMessage } from '../../domain/entities/ChatMessage';
import type { ChatRoom } from '../../domain/entities/ChatRoom';
import type { ProjectMember } from '../../domain/entities/ProjectMember';
import type { ChatRepository } from '../../domain/repositories/ChatRepository';
import type { ChatRemoteDataSource } from '../datasources/ChatRemoteDataSource';

export class ChatRepositoryImpl implements ChatRepository {
  constructor(private readonly datasource: ChatRemoteDataSource) {}

  listRooms(projectId: string): Promise<ChatRoom[]> {
    return this.datasource.listRooms(projectId);
  }

  listMessages(roomId: string): Promise<ChatMessage[]> {
    return this.datasource.listMessages(roomId);
  }

  listParticipants(roomId: string): Promise<ProjectMember[]> {
    return this.datasource.listParticipants(roomId);
  }

  openPrivate(projectId: string, peerId: string): Promise<ChatRoom> {
    return this.datasource.openPrivate(projectId, peerId);
  }

  createGroup(projectId: string, name: string, members: string[]): Promise<ChatRoom> {
    return this.datasource.createGroup(projectId, name, members);
  }

  updateGroup(roomId: string, name: string, members: string[]): Promise<ChatRoom> {
    return this.datasource.updateGroup(roomId, name, members);
  }

  deactivateGroup(roomId: string): Promise<void> {
    return this.datasource.deactivateGroup(roomId);
  }

  prepareMessage(roomId: string, content: string): Promise<string> {
    return this.datasource.prepareMessage(roomId, content);
  }

  sendMessage(roomId: string, token: string): Promise<ChatMessage> {
    return this.datasource.sendMessage(roomId, token);
  }
}
