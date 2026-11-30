import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';

const require = createRequire(process.argv[2] ? resolve(process.argv[2], 'package.json') : import.meta.url);
const { PGlite } = require('@electric-sql/pglite');

const db = new PGlite();
const server = new URL('../../src/features/collaboration/server/', import.meta.url);
const sql = name => readFile(new URL(name, server), 'utf8');
const fixtures = new URL('chat-fixture.sql', import.meta.url);
try {
  // Drop the UTF-8 BOM if the scripts were written by Windows PowerShell.
  await db.exec((await readFile(fixtures, 'utf8')).replace(/^\uFEFF/, ''));
  await db.exec((await sql('01_chat_operations.sql')).replace(/^\uFEFF/, ''));
  await db.exec('GRANT USAGE ON SCHEMA metacore_chat TO chat_test_executor; GRANT EXECUTE ON FUNCTION metacore_chat.run(text,jsonb) TO chat_test_executor;');
  const wrappers = new Map([...((await sql('02_saved_queries.sql')).matchAll(/-- Save separately as (chat_\w+)\r?\n([^;]+);/g))].map(match => [match[1], match[2]]));
  const run = (actor, op, ...args) => db.transaction(async tx => {
    await tx.exec('SET LOCAL ROLE chat_test_executor');
    if (actor) await tx.query("SELECT set_config('metacore.auth_uid', $1, true)", [actor]);
    const result = await tx.query(wrappers.get('chat_' + op), args);
    return result.rows.map(row => row.payload);
  });
  await assert.rejects(run(null, 'list_rooms', '7'), { code: '42501' });
  await assert.rejects(db.transaction(async tx => {
    await tx.exec('SET LOCAL ROLE chat_test_outsider');
    await tx.query(wrappers.get('chat_list_rooms'), ['7']);
  }), { code: '42501' });
  assert.deepEqual(await run('uid-c', 'list_rooms', '7'), []);
  await assert.rejects(run('uid-a', 'open_private', '7', '15'), { code: '42501' });
  const [ab] = await run('uid-a', 'open_private', '7', '12');
  assert.equal((await run('uid-b', 'open_private', '7', '11'))[0].id_chat, ab.id_chat);
  assert.equal((await run('uid-a', 'list_rooms', '7'))[0].id_chat, ab.id_chat);
  assert.deepEqual((await run('uid-b', 'list_participants', ab.id_chat)).map(p => p.nombre_usuario), ['A', 'B']);
  await assert.rejects(run('uid-c', 'list_messages', ab.id_chat), { code: '42501' });
  await assert.rejects(run('uid-c', 'list_participants', ab.id_chat), { code: '42501' });
  await assert.rejects(run('uid-a', 'prepare_message', ab.id_chat, '   '), { code: '22023' });
  const [{ token }] = await run('uid-a', 'prepare_message', ab.id_chat, 'Hola');
  await assert.rejects(run('uid-b', 'send_message', ab.id_chat, token), { code: '42501' });
  const [sent] = await run('uid-a', 'send_message', ab.id_chat, token);
  assert.deepEqual(await run('uid-a', 'send_message', ab.id_chat, token), [sent]);
  assert.deepEqual(await run('uid-b', 'list_messages', ab.id_chat), [sent]);
  const [reply] = await run('uid-b', 'prepare_message', ab.id_chat, 'Respuesta');
  await run('uid-b', 'send_message', ab.id_chat, reply.token);
  assert.deepEqual((await run('uid-a', 'list_messages', ab.id_chat)).map(m => m.contenido), ['Hola', 'Respuesta']);
  await assert.rejects(run('uid-b', 'create_group', '7', 'Equipo', '["11","12","13"]'), { code: '42501' });
  await assert.rejects(run('uid-a', 'create_group', '7', 'Equipo', '["11","12","15"]'), { code: '22023' });
  const [group] = await run('uid-a', 'create_group', '7', 'Equipo', '["11","12","13"]');
  await assert.rejects(run('uid-b', 'update_group', group.id_chat, 'Nuevo', '["11","12","13"]'), { code: '42501' });
  const [edited] = await run('uid-a', 'update_group', group.id_chat, 'Nuevo', '["11","13","14"]');
  assert.deepEqual(edited.participantes, ['11', '13', '14']);
  await assert.rejects(run('uid-b', 'list_messages', group.id_chat), { code: '42501' });
  const [restored] = await run('uid-a', 'update_group', group.id_chat, 'Equipo', '["11","12","13"]');
  assert.deepEqual(restored.participantes, ['11', '12', '13']);
  await assert.rejects(run('uid-b', 'deactivate_group', group.id_chat), { code: '42501' });
  await run('uid-a', 'deactivate_group', group.id_chat);
  await assert.rejects(run('uid-a', 'prepare_message', group.id_chat, 'Hola'), { code: '42501' });
  assert.deepEqual((await run('uid-a', 'list_rooms', '7')).map(r => r.id_chat), [ab.id_chat]);
  await db.exec('ALTER TABLE chat_participante ADD CONSTRAINT reject_test_member CHECK (id_usuario <> 14) NOT VALID');
  await assert.rejects(run('uid-a', 'create_group', '7', 'Fallido', '["11","13","14"]'), { code: '23514' });
  assert.equal((await db.query("SELECT count(*)::int AS n FROM chat_conversacion WHERE nombre = 'Fallido'")).rows[0].n, 0);
  console.log('Chat SQL: authorization, private reuse, group rollback, participants and message replay passed.');
} finally {
  await db.close();
}
