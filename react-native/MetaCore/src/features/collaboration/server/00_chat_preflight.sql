-- Read-only deployment inventory. Run in the Roble contract database.
SELECT table_name, column_name, data_type, is_nullable, column_default, is_identity
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name IN ('usuario','proyecto','integrantes','chat_conversacion','chat_participante','chat_mensaje')
ORDER BY table_name, ordinal_position;

SELECT conrelid::regclass AS relation, conname, pg_get_constraintdef(oid) AS definition
FROM pg_constraint WHERE conrelid IN (
  'public.chat_conversacion'::regclass, 'public.chat_participante'::regclass, 'public.chat_mensaje'::regclass
);

SELECT tgrelid::regclass AS relation, tgname, tgenabled, pg_get_triggerdef(oid) AS definition
FROM pg_trigger WHERE NOT tgisinternal AND tgrelid IN (
  'public.chat_conversacion'::regclass, 'public.chat_participante'::regclass, 'public.chat_mensaje'::regclass
);

SELECT schemaname, tablename, policyname, roles, cmd, qual, with_check
FROM pg_policies WHERE schemaname = 'public'
  AND tablename IN ('usuario','proyecto','integrantes','chat_conversacion','chat_participante','chat_mensaje');
