/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { RobleApiHttpException } from 'roble-client';
import { ChatRemoteDataSource } from '../../src/features/collaboration/data/datasources/ChatRemoteDataSource';
import { ChatRepositoryImpl } from '../../src/features/collaboration/data/repositories/ChatRepositoryImpl';

const timestamp = '2026-11-29T12:00:00Z';
const privateRoom = {
  id_chat: '9007199254740993', id_proyecto: 7, tipo: 'private', nombre: null,
  id_creador: '11', fecha_creacion: timestamp, activo: true, participantes: ['11', 12],
};
const group = { ...privateRoom, id_chat: '40', tipo: 'group', nombre: 'Equipo', participantes: [11, 12, 13] };
const message = {
  id_mensaje: '90', id_chat: privateRoom.id_chat, id_usuario_emisor: 11,
  contenido: 'Hola', fecha_envio: timestamp,
};

function fixture(respond: (name: string, params: unknown[]) => unknown[], enabled = true, isLoggedIn = true) {
  const calls: [string, unknown[]][] = [];
  const datasource = new ChatRemoteDataSource({
    isLoggedIn,
    async executeQueryByName(name, params = []) {
      calls.push([name, params]);
      const rows = respond(name, params).map(payload => ({ payload }));
      return { success: true, command: 'SELECT', rows, rowCount: rows.length, fields: [] };
    },
  }, enabled);
  return { repo: new ChatRepositoryImpl(datasource), calls };
}

test('blocks both reads and writes before calling Roble when disabled or signed out', async () => {
  for (const [enabled, loggedIn] of [[false, true], [true, false]]) {
    const { repo, calls } = fixture(() => [], enabled, loggedIn);
    await assert.rejects(repo.listMessages('40'), /Roble|sesión/);
    await assert.rejects(repo.createGroup('7', 'Equipo', ['11', '12', '13']), /Roble|sesión/);
    assert.deepEqual(calls, []);
  }
});

test('opens or reuses a private chat through one server operation and preserves its bigint ID', async () => {
  const { repo, calls } = fixture(() => [privateRoom]);
  const first = await repo.openPrivate('7', '12');
  const second = await repo.openPrivate('7', '12');
  assert.equal(first.id, privateRoom.id_chat);
  assert.deepEqual(first, second);
  assert.deepEqual(first.members, ['11', '12']);
  assert.deepEqual(calls, Array(2).fill(['chat_open_private', ['7', '12']]));
});

test('rejects an unsafe numeric ID or a conversation from another project', async () => {
  await assert.rejects(fixture(() => [{ ...privateRoom, id_chat: 9007199254740992 }]).repo.listRooms('7'), /identificador/i);
  await assert.rejects(fixture(() => [privateRoom]).repo.listRooms('8'), /Proyecto/);
});

test('sends group changes as a complete membership and requires confirmation of deactivation', async () => {
  const { repo, calls } = fixture(name => {
    if (name === 'chat_deactivate_group') return [{ id_chat: '40', activo: false }];
    return [name === 'chat_update_group' ? { ...group, nombre: 'Nuevo', participantes: [11, 13, 14] } : group];
  });
  assert.equal((await repo.createGroup('7', 'Equipo', ['11', '12', '13'])).id, '40');
  assert.deepEqual((await repo.updateGroup('40', 'Nuevo', ['11', '13', '14'])).members, ['11', '13', '14']);
  await repo.deactivateGroup('40');
  assert.deepEqual(calls, [
    ['chat_create_group', ['7', 'Equipo', JSON.stringify(['11', '12', '13'])]],
    ['chat_update_group', ['40', 'Nuevo', JSON.stringify(['11', '13', '14'])]],
    ['chat_deactivate_group', ['40']],
  ]);
  await assert.rejects(fixture(() => []).repo.deactivateGroup('40'), /confirmó/);
});

test('passes the same server token to retry an uncertain send and reads ordered history', async () => {
  let sendCount = 0;
  const { repo, calls } = fixture(name => {
    if (name === 'chat_prepare_message') return [{ token: 'server-token' }];
    if (name === 'chat_send_message') {
      if (++sendCount === 1) throw new Error('Disconnected after commit');
      return [message];
    }
    return [{ ...message, id_mensaje: '91', fecha_envio: '2026-11-29T13:00:00Z' }, message];
  });
  const token = await repo.prepareMessage(privateRoom.id_chat, 'Hola');
  await assert.rejects(repo.sendMessage(privateRoom.id_chat, token), /Intenta de nuevo/);
  assert.equal((await repo.sendMessage(privateRoom.id_chat, token)).id, '90');
  assert.deepEqual(calls.slice(1).map(([, params]) => params), Array(2).fill([privateRoom.id_chat, token]));
  assert.deepEqual((await repo.listMessages(privateRoom.id_chat)).map(item => item.id), ['90', '91']);
});

test('propagates access denial and rejects history for another room', async () => {
  const { repo } = fixture(() => { throw new RobleApiHttpException(403, 'Forbidden'); });
  await assert.rejects(repo.listMessages('40'), /denegó/);
  await assert.rejects(fixture(() => [message]).repo.listMessages('40'), /Historial/);
  const missing = fixture(() => { throw new RobleApiHttpException(404, 'Not found'); });
  await assert.rejects(missing.repo.listRooms('7'), /no está disponible/);
  await assert.rejects(fixture(() => [[]]).repo.listRooms('7'), /no confirmó/);
});

test('loads active participants through the protected room query', async () => {
  const row = { id_chat: '40', id_usuario: '11', nombre_usuario: 'Ana', rol: 'Líder' };
  const { repo, calls } = fixture(() => [row]);
  assert.deepEqual(await repo.listParticipants('40'), [{ id: '11', name: 'Ana', role: 'Líder' }]);
  assert.deepEqual(calls, [['chat_list_participants', ['40']]]);
  await assert.rejects(repo.listParticipants('41'), /Participantes/);
});
