import type { ChatMessage } from '../entities/ChatMessage';
import type { ChatRoom } from '../entities/ChatRoom';
import type { ProjectMember } from '../entities/ProjectMember';

export interface ChatRepository {
  listRooms(projectId: string): Promise<ChatRoom[]>;
  listMessages(roomId: string): Promise<ChatMessage[]>;
  listParticipants(roomId: string): Promise<ProjectMember[]>;
  openPrivate(projectId: string, peerId: string): Promise<ChatRoom>;
  createGroup(projectId: string, name: string, members: string[]): Promise<ChatRoom>;
  updateGroup(roomId: string, name: string, members: string[]): Promise<ChatRoom>;
  deactivateGroup(roomId: string): Promise<void>;
  prepareMessage(roomId: string, content: string): Promise<string>;
  sendMessage(roomId: string, token: string): Promise<ChatMessage>;
}
