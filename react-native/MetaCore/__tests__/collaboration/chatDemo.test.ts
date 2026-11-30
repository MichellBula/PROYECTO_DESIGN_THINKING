/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ChatLocalDataSource } from '../../src/features/collaboration/data/datasources/ChatLocalDataSource';

test('demo opens seeded chats and keeps group, messages and board in the same session', async () => {
  const user = { id: 'demo-user', name: 'Alex' };
  const local = new ChatLocalDataSource(user);
  const roster = [
    { id: '12', name: 'Sandra', role: 'Diseño' },
    { id: '13', name: 'Felipe', role: 'Desarrollo' },
  ];
  const project = local.project('7', 'Proyecto de prueba', roster);
  assert.equal(local.project('7').name, project.name);
  const rooms = await local.listRooms('7');
  assert.deepEqual(rooms.map(room => room.type), ['private', 'group']);
  assert.deepEqual(new Set((await local.listMessages(rooms[0].id)).map(message => message.senderId)),
    new Set([user.id, '12']));
  assert.equal(rooms[0].name, 'Sandra');
  const group = await local.createGroup('7', 'Grupo de prueba', project.members.map(member => member.id));
  assert.equal((await local.listRooms('7')).at(-1)?.id, group.id);
  assert.deepEqual(await local.listParticipants(group.id), project.members);
  const sample = await local.readBoard('7', group.id);
  assert.ok(sample.some(element => element.type === 'text'));
  await local.writeBoard('7', group.id, []);
  assert.deepEqual(await local.readBoard('7', group.id), []);
  const token = await local.prepareMessage(group.id, 'Hola equipo');
  await local.sendMessage(group.id, token);
  await local.sendMessage(group.id, token);
  assert.equal((await local.listMessages(group.id)).length, 1);
  assert.deepEqual(await local.listRooms('8'), []);
  const nextSession = new ChatLocalDataSource(user);
  nextSession.project('7', project.name, roster);
  assert.equal((await nextSession.listRooms('7')).length, 2);
});
