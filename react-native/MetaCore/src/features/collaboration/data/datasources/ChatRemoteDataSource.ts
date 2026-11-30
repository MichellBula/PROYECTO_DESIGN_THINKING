import { RobleApiHttpException, type RobleApiClient } from 'roble-client';
import type { ChatMessage } from '../../domain/entities/ChatMessage';
import type { ChatRoom } from '../../domain/entities/ChatRoom';
import type { ProjectMember } from '../../domain/entities/ProjectMember';

type Row = Record<string, unknown>;
type Client = Pick<RobleApiClient, 'executeQueryByName' | 'isLoggedIn'>;

// Preserve bigint precisely across JSON and navigation.
function id(value: unknown): string {
  const result = typeof value === 'string' ||
    (typeof value === 'number' && Number.isSafeInteger(value)) ? String(value) : '';
  if (!/^[1-9][0-9]{0,18}$/.test(result) ||
    (result.length === 19 && result > '9223372036854775807')) {
    throw new Error('Identificador de chat inválido.');
  }
  return result;
}

function text(value: unknown): string {
  if (typeof value !== 'string' || !value.trim()) throw new Error('Respuesta de chat incompleta.');
  return value;
}

function date(value: unknown): string {
  const timestamp = text(value);
  if (!/(?:Z|[+-][0-9]{2}:[0-9]{2})$/i.test(timestamp)) {
    throw new Error('Roble devolvió una fecha sin zona horaria.');
  }
  const result = new Date(timestamp);
  if (!Number.isFinite(result.getTime())) throw new Error('Fecha de chat inválida.');
  return result.toISOString();
}

function mapRoom(row: Row): ChatRoom {
  if ((row.tipo !== 'private' && row.tipo !== 'group') || !Array.isArray(row.participantes)) {
    throw new Error('Roble devolvió una conversación inválida.');
  }
  const members = row.participantes.map(id);
  if (row.activo !== true || new Set(members).size !== members.length ||
    (row.tipo === 'private' ? members.length !== 2 : members.length < 3)) {
    throw new Error('Roble devolvió una membresía inválida.');
  }
  return {
    id: id(row.id_chat),
    projectId: id(row.id_proyecto),
    type: row.tipo,
    name: row.tipo === 'group' ? text(row.nombre) : 'Chat privado',
    members,
    lastMessage: typeof row.ultimo_mensaje === 'string' ? row.ultimo_mensaje : undefined,
    createdBy: id(row.id_creador),
    createdAt: date(row.fecha_creacion),
  };
}

function mapMessage(row: Row): ChatMessage {
  return {
    id: id(row.id_mensaje),
    roomId: id(row.id_chat),
    senderId: id(row.id_usuario_emisor),
    text: text(row.contenido),
    sentAt: date(row.fecha_envio),
  };
}

function confirmGroup(room: ChatRoom, name: string, members: string[]): ChatRoom {
  if (room.type !== 'group' || room.name !== name || room.members.length !== members.length ||
    !members.every(member => room.members.includes(member))) {
    throw new Error('Roble no confirmó todos los cambios del grupo.');
  }
  return room;
}

/** Adapts saved queries that must be provisioned and authorized in Roble. */
export class ChatRemoteDataSource {
  constructor(private readonly roble: Client, private readonly enabled: boolean) {}

  private async query(name: string, params: unknown[]): Promise<Row[]> {
    if (!this.roble.isLoggedIn) throw new Error('Inicia sesión para usar los chats.');
    if (!this.enabled) throw new Error('Los chats esperan la configuración de acceso en Roble.');
    const result = await this.roble.executeQueryByName(name, params).catch((error: unknown) => {
      const status = error instanceof RobleApiHttpException ? error.statusCode : undefined;
      if (status === 401 || status === 403) throw new Error('Roble denegó el acceso al chat.');
      if (status === 404) throw new Error('La operación o conversación no está disponible en Roble.');
      throw new Error('No se pudo completar la operación de chat. Intenta de nuevo.', { cause: error });
    });
    if (!result.success) throw new Error('Roble no confirmó la consulta de chat.');
    return result.rows.map((row: { payload?: unknown } | null) => {
      const payload = row?.payload;
      if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
        throw new Error('Roble no confirmó la consulta de chat.');
      }
      return payload as Row;
    });
  }

  private async one(name: string, params: unknown[]): Promise<Row> {
    const rows = await this.query(name, params);
    if (rows.length !== 1) throw new Error('Roble no confirmó la operación de chat.');
    return rows[0];
  }

  async listRooms(projectId: string): Promise<ChatRoom[]> {
    const rooms = (await this.query('chat_list_rooms', [id(projectId)])).map(mapRoom);
    if (rooms.some(room => room.projectId !== projectId)) throw new Error('Proyecto de chat inválido.');
    return rooms;
  }

  async listMessages(roomId: string): Promise<ChatMessage[]> {
    const messages = (await this.query('chat_list_messages', [id(roomId)])).map(mapMessage);
    if (messages.some(message => message.roomId !== roomId)) throw new Error('Historial de chat inválido.');
    return messages.sort((a, b) => a.sentAt.localeCompare(b.sentAt) ||
      a.id.length - b.id.length || a.id.localeCompare(b.id));
  }

  async listParticipants(roomId: string): Promise<ProjectMember[]> {
    const rows = await this.query('chat_list_participants', [id(roomId)]);
    return rows.map(row => {
      if (id(row.id_chat) !== roomId) throw new Error('Participantes de chat inválidos.');
      return { id: id(row.id_usuario), name: text(row.nombre_usuario), role: text(row.rol) };
    });
  }

  async openPrivate(projectId: string, peerId: string): Promise<ChatRoom> {
    const room = mapRoom(await this.one('chat_open_private', [id(projectId), id(peerId)]));
    if (room.projectId !== projectId || room.type !== 'private' || !room.members.includes(peerId)) {
      throw new Error('Roble no confirmó el chat privado solicitado.');
    }
    return room;
  }

  async createGroup(projectId: string, name: string, members: string[]): Promise<ChatRoom> {
    const room = mapRoom(await this.one('chat_create_group', [id(projectId), name, JSON.stringify(members.map(id))]));
    if (room.projectId !== projectId) throw new Error('Grupo inválido.');
    return confirmGroup(room, name, members);
  }

  async updateGroup(roomId: string, name: string, members: string[]): Promise<ChatRoom> {
    const room = mapRoom(await this.one('chat_update_group', [id(roomId), name, JSON.stringify(members.map(id))]));
    if (room.id !== roomId) throw new Error('Grupo inválido.');
    return confirmGroup(room, name, members);
  }

  async deactivateGroup(roomId: string): Promise<void> {
    const row = await this.one('chat_deactivate_group', [id(roomId)]);
    if (id(row.id_chat) !== roomId || row.activo !== false) {
      throw new Error('Roble no confirmó la desactivación del grupo.');
    }
  }

  async prepareMessage(roomId: string, content: string): Promise<string> {
    return text((await this.one('chat_prepare_message', [id(roomId), content])).token);
  }

  async sendMessage(roomId: string, token: string): Promise<ChatMessage> {
    const message = mapMessage(await this.one('chat_send_message', [id(roomId), text(token)]));
    if (message.roomId !== roomId) throw new Error('Roble no confirmó el mensaje solicitado.');
    return message;
  }
}
