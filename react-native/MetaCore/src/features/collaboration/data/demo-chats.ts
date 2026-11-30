import type { ChatMessage } from '../domain/entities/ChatMessage';
import type { ChatRoom } from '../domain/entities/ChatRoom';

export const initialRooms: ChatRoom[] = [
  {
    id: 'demo-private-maria',
    projectId: 'mydailypet',
    type: 'private',
    name: 'María López',
    members: ['u2', 'demo-user'],
    createdBy: 'demo-user',
    createdAt: '2026-11-09T16:00:00.000Z',
  },
  {
    id: 'demo-group-pet',
    projectId: 'mydailypet',
    type: 'group',
    name: 'Diseño y bienestar',
    members: ['u2', 'demo-user', 'u-ana'],
    createdBy: 'u2',
    createdAt: '2026-11-09T16:30:00.000Z',
  },
];

export const initialMessages: ChatMessage[] = [
  {
    id: 'demo-m1',
    roomId: 'demo-private-maria',
    senderId: 'u2',
    text: '¡Hola! ¿Cómo va el diseño del proyecto?',
    sentAt: '2026-11-09T16:01:00.000Z',
  },
  {
    id: 'demo-m2',
    roomId: 'demo-private-maria',
    senderId: 'demo-user',
    text: '¡Muy bien! Preparé la primera propuesta.',
    sentAt: '2026-11-09T16:02:00.000Z',
  },
  {
    id: 'demo-m3',
    roomId: 'demo-group-pet',
    senderId: 'u2',
    text: 'Equipo, revisemos las ideas de la interfaz.',
    sentAt: '2026-11-09T17:00:00.000Z',
  },
  {
    id: 'demo-m4',
    roomId: 'demo-group-pet',
    senderId: 'u-ana',
    text: 'Yo puedo preparar el flujo de navegación.',
    sentAt: '2026-11-09T17:03:00.000Z',
  },
];
