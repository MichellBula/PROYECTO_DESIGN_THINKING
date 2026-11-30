export type ChatRoom = {
  id: string;
  projectId: string;
  type: 'private' | 'group';
  name: string;
  members: string[];
  createdBy: string;
  createdAt: string;
  lastMessage?: string;
};