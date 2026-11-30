import type { BoardElement } from '@/features/board/domain/entities/BoardElement';
import type { BoardRepository } from '@/features/board/domain/repositories/BoardRepository';
import type { ChatMessage } from '../../domain/entities/ChatMessage';
import type { ChatRoom } from '../../domain/entities/ChatRoom';
import type { ProjectMember } from '../../domain/entities/ProjectMember';
import type { ChatRepository } from '../../domain/repositories/ChatRepository';
import { initialMessages, initialRooms } from '../demo-chats';

const boardSample: BoardElement[] = [
  { id: 'demo-card', type: 'shape', shape: 'rectangle', start: { x: 150, y: 110 },
    end: { x: 332, y: 210 }, color: '#5274E0', size: 2, opacity: 1 },
  { id: 'demo-title', type: 'text', position: { x: 162, y: 132 },
    text: 'Plan del equipo\n• Revisar prototipo\n• Preparar la entrega', color: '#5274E0', fontSize: 14, opacity: 1 },
];

/** Session-scoped fixtures and edits for the offline chat demonstration. */
export class ChatLocalDataSource implements ChatRepository, BoardRepository {
  private readonly rooms = new Map<string, ChatRoom>();
  private readonly histories = new Map<string, ChatMessage[]>();
  private readonly names = new Map<string, string>();
  private readonly rosters = new Map<string, ProjectMember[]>();
  private readonly boards = new Map<string, BoardElement[]>();
  private readonly drafts = new Map<string, { roomId: string; content: string }>();
  private nextId = 0;

  constructor(private readonly user: { id: string; name: string }) {}

  project(id: string, name?: string, members?: ProjectMember[]) {
    if (name?.trim()) this.names.set(id, name);
    if (members) this.rosters.set(id, members);
    const roster = this.rosters.get(id) ?? [];
    return {
      id, name: this.names.get(id) ?? 'Proyecto', leaderId: this.user.id,
      members: [{ ...this.user, role: 'Líder' }, ...roster.filter(member => member.id !== this.user.id)],
    };
  }

  private readonly seeded = new Set<string>();

  private seed(projectId: string) {
    if (this.seeded.has(projectId) || !this.rosters.has(projectId)) return;
    this.seeded.add(projectId);
    const [peer, teammate] = this.project(projectId).members.slice(1);
    const ids = new Map([['demo-user', this.user.id], ['u2', peer?.id], ['u-ana', teammate?.id]]);
    for (const example of initialRooms) {
      const members = example.members.flatMap(id => ids.get(id) ?? []);
      if (members.length !== example.members.length || !peer) continue;
      const id = `sample:${projectId}:${example.id}`;
      const history = initialMessages.filter(message => message.roomId === example.id).map(message => ({
        ...message, id: `${id}:${message.id}`, roomId: id, senderId: ids.get(message.senderId) ?? this.user.id,
      }));
      this.rooms.set(id, {
        ...example, id, projectId, members, name: example.type === 'private' ? peer.name : example.name,
        createdBy: this.user.id, lastMessage: history.at(-1)?.text,
      });
      this.histories.set(id, history);
    }
  }

  private room(roomId: string) {
    const room = this.rooms.get(roomId);
    if (!room) throw new Error('La conversación de demostración ya no está disponible.');
    return room;
  }

  async listRooms(projectId: string) {
    this.seed(projectId);
    return [...this.rooms.values()].filter(room => room.projectId === projectId);
  }

  async listMessages(roomId: string) {
    this.room(roomId);
    return this.histories.get(roomId) ?? [];
  }

  async listParticipants(roomId: string) {
    const room = this.room(roomId);
    return this.project(room.projectId).members.filter(member => room.members.includes(member.id));
  }

  async openPrivate(projectId: string, peerId: string) {
    this.seed(projectId);
    const existing = [...this.rooms.values()].find(room =>
      room.projectId === projectId && room.type === 'private' && room.members.includes(peerId));
    const peer = this.project(projectId).members.find(member => member.id === peerId && member.id !== this.user.id);
    if (!peer) throw new Error('Selecciona otro integrante del proyecto.');
    return existing ?? this.addRoom(projectId, 'private', peer.name, [this.user.id, peerId]);
  }

  async createGroup(projectId: string, name: string, members: string[]) {
    this.seed(projectId);
    return this.addRoom(projectId, 'group', name, members);
  }

  private addRoom(projectId: string, type: ChatRoom['type'], name: string, members: string[]) {
    const room: ChatRoom = {
      id: `demo-room-${++this.nextId}`, projectId, type, name, members: [...members],
      createdBy: this.user.id, createdAt: new Date().toISOString(),
    };
    this.rooms.set(room.id, room);
    return room;
  }

  async updateGroup(roomId: string, name: string, members: string[]) {
    const room = { ...this.room(roomId), name, members: [...members] };
    this.rooms.set(roomId, room);
    return room;
  }

  async deactivateGroup(roomId: string) {
    this.rooms.delete(roomId);
    this.histories.delete(roomId);
  }

  async prepareMessage(roomId: string, content: string) {
    this.room(roomId);
    const token = `demo-message-${++this.nextId}`;
    this.drafts.set(token, { roomId, content });
    return token;
  }

  async sendMessage(roomId: string, token: string) {
    const room = this.room(roomId);
    const history = this.histories.get(roomId) ?? [];
    const sent = history.find(message => message.id === token);
    if (sent) return sent;
    const draft = this.drafts.get(token);
    if (draft?.roomId !== roomId) throw new Error('El mensaje de demostración no está disponible.');
    const message: ChatMessage = {
      id: token, roomId, senderId: this.user.id, text: draft.content, sentAt: new Date().toISOString(),
    };
    this.histories.set(roomId, [...history, message]);
    this.rooms.set(roomId, { ...room, lastMessage: message.text });
    this.drafts.delete(token);
    return message;
  }

  async readBoard(projectId: string, roomId: string) {
    const room = this.rooms.get(roomId);
    if (room?.projectId !== projectId || room.type !== 'group') return [];
    return this.boards.get(roomId) ?? boardSample;
  }

  async writeBoard(projectId: string, roomId: string, elements: BoardElement[]) {
    if (this.rooms.get(roomId)?.projectId === projectId) this.boards.set(roomId, elements);
  }

  async removeBoard(_projectId: string, roomId: string) {
    this.boards.delete(roomId);
  }
}
