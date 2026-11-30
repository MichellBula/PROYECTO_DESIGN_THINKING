-- Run as a dedicated owner in the contract database. Assumes the tables are in public.
BEGIN;
CREATE SCHEMA metacore_chat;
REVOKE ALL ON SCHEMA metacore_chat FROM PUBLIC;
SET LOCAL search_path = pg_catalog, metacore_chat;

-- Preserve existing ID defaults/triggers. Only request state uses a UUID.
CREATE TABLE metacore_chat.message_request (
  token uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor bigint NOT NULL,
  room bigint NOT NULL,
  content text,
  message_id bigint,
  CHECK ((message_id IS NULL) = (content IS NOT NULL))
);

CREATE FUNCTION metacore_chat.actor() RETURNS bigint
LANGUAGE plpgsql SET search_path = pg_catalog AS $$
DECLARE
  uid text := nullif(current_setting('metacore.auth_uid', true), '');
  actor_id bigint;
BEGIN
  IF uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;
  SELECT u.id_usuario INTO STRICT actor_id FROM public.usuario u
  WHERE u.id_autenticador::text = uid;
  RETURN actor_id;
EXCEPTION WHEN no_data_found OR too_many_rows THEN
  RAISE EXCEPTION 'Invalid authenticated profile' USING ERRCODE = '42501';
END;
$$;

CREATE FUNCTION metacore_chat.project_member(project_id bigint, user_id bigint) RETURNS boolean
LANGUAGE sql STABLE SET search_path = pg_catalog AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.proyecto p JOIN public.usuario u ON u.id_usuario = user_id
    WHERE p.id_proyecto = project_id AND (p.id_creador = user_id OR EXISTS (
      SELECT 1 FROM public.integrantes i WHERE i.id_proyecto = project_id AND i.id_usuario = user_id
    ))
  );
$$;

CREATE FUNCTION metacore_chat.room_allowed(room_id bigint, user_id bigint) RETURNS boolean
LANGUAGE sql STABLE SET search_path = pg_catalog AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.chat_conversacion c JOIN public.chat_participante m
      ON m.id_chats = c.id_chat
    WHERE c.id_chat = room_id AND c.activo AND m.activo AND m.id_usuario = user_id
      AND metacore_chat.project_member(c.id_proyecto, user_id)
  );
$$;

CREATE FUNCTION metacore_chat.room_payload(room_id bigint) RETURNS jsonb
LANGUAGE sql STABLE SET search_path = pg_catalog SET timezone = 'UTC' AS $$
  SELECT jsonb_build_object(
    'id_chat', c.id_chat::text, 'id_proyecto', c.id_proyecto::text, 'tipo', c.tipo,
    'nombre', c.nombre, 'id_creador', c.id_creador::text, 'activo', c.activo,
    'fecha_creacion', c.fecha_creacion::timestamptz,
    'participantes', coalesce((
      SELECT jsonb_agg(m.id_usuario::text ORDER BY m.id_usuario) FROM public.chat_participante m
      WHERE m.id_chats = c.id_chat AND m.activo
    ), '[]'::jsonb),
    'ultimo_mensaje', (
      SELECT m.contenido FROM public.chat_mensaje m WHERE m.id_chat = c.id_chat
      ORDER BY m.fecha_envio DESC, m.id_mensaje DESC LIMIT 1
    )
  )
  FROM public.chat_conversacion c WHERE c.id_chat = room_id;
$$;

CREATE FUNCTION metacore_chat.message_payload(message public.chat_mensaje) RETURNS jsonb
LANGUAGE sql STABLE SET search_path = pg_catalog SET timezone = 'UTC' AS $$
  SELECT jsonb_build_object(
    'id_mensaje', message.id_mensaje::text, 'id_chat', message.id_chat::text,
    'id_usuario_emisor', message.id_usuario_emisor::text,
    'contenido', message.contenido, 'fecha_envio', message.fecha_envio::timestamptz
  );
$$;

-- Only a trusted executor may call this entry point. The client never supplies actor identity.
CREATE FUNCTION metacore_chat.run(operation text, args jsonb) RETURNS SETOF jsonb
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog SET timezone = 'UTC' AS $$
DECLARE
  actor_id bigint := metacore_chat.actor();
  target_id bigint := (args->>0)::bigint;
  project_id bigint;
  room_id bigint;
  peer_id bigint;
  room_type text;
  group_name text;
  selected bigint[];
  body text;
  request metacore_chat.message_request%ROWTYPE;
  message public.chat_mensaje%ROWTYPE;
  creator public.chat_conversacion.id_creador%TYPE := actor_id::text;
BEGIN
  IF target_id IS NULL OR target_id <= 0 THEN
    RAISE EXCEPTION 'Invalid chat target' USING ERRCODE = '22023';
  END IF;

  IF operation = 'chat_list_rooms' THEN
    IF NOT metacore_chat.project_member(target_id, actor_id) THEN
      RAISE EXCEPTION 'Project access denied' USING ERRCODE = '42501';
    END IF;
    RETURN QUERY SELECT metacore_chat.room_payload(c.id_chat)
    FROM public.chat_conversacion c
    WHERE c.id_proyecto = target_id AND metacore_chat.room_allowed(c.id_chat, actor_id)
    ORDER BY c.fecha_creacion DESC, c.id_chat DESC;
    RETURN;
  END IF;

  IF operation IN ('chat_open_private', 'chat_create_group') THEN
    project_id := target_id;
  ELSE
    -- Serialize writes (including sends and removals) against the same room.
    IF operation IN ('chat_update_group', 'chat_deactivate_group', 'chat_prepare_message', 'chat_send_message') THEN
      SELECT c.id_proyecto, c.tipo INTO project_id, room_type
      FROM public.chat_conversacion c WHERE c.id_chat = target_id AND c.activo FOR UPDATE;
    ELSE
      SELECT c.id_proyecto, c.tipo INTO project_id, room_type
      FROM public.chat_conversacion c WHERE c.id_chat = target_id AND c.activo;
    END IF;
    room_id := target_id;
    IF project_id IS NULL OR NOT metacore_chat.room_allowed(room_id, actor_id) THEN
      RAISE EXCEPTION 'Chat access denied' USING ERRCODE = '42501';
    END IF;
  END IF;

  IF operation = 'chat_open_private' THEN
    peer_id := (args->>1)::bigint;
    IF peer_id IS NULL OR peer_id = actor_id OR
      NOT metacore_chat.project_member(project_id, actor_id) OR
      NOT metacore_chat.project_member(project_id, peer_id) THEN
      RAISE EXCEPTION 'Private chat access denied' USING ERRCODE = '42501';
    END IF;
    -- Lock by project before looking up this unordered pair. All creators use this path.
    IF current_setting('transaction_isolation') <> 'read committed' THEN
      RAISE EXCEPTION 'Private chats require READ COMMITTED' USING ERRCODE = '25000';
    END IF;
    PERFORM pg_advisory_xact_lock(hashtextextended('metacore/private/' || project_id::text, 0));
    SELECT c.id_chat INTO room_id FROM public.chat_conversacion c
    JOIN public.chat_participante m ON m.id_chats = c.id_chat AND m.activo
    WHERE c.id_proyecto = project_id AND c.tipo = 'private' AND c.activo
    GROUP BY c.id_chat
    HAVING count(*) = 2 AND bool_or(m.id_usuario = actor_id) AND bool_or(m.id_usuario = peer_id)
    ORDER BY c.id_chat LIMIT 1;
    IF room_id IS NULL THEN
      INSERT INTO public.chat_conversacion (id_proyecto, tipo, nombre, id_creador, fecha_creacion, activo)
      VALUES (project_id, 'private', NULL, creator, now(), true) RETURNING id_chat INTO room_id;
      INSERT INTO public.chat_participante (id_chats, id_usuario, fecha_union, activo)
      VALUES (room_id, actor_id, now(), true), (room_id, peer_id, now(), true);
    END IF;
    RETURN NEXT metacore_chat.room_payload(room_id);
    RETURN;
  END IF;

  IF operation IN ('chat_create_group', 'chat_update_group', 'chat_deactivate_group') THEN
    IF (operation <> 'chat_create_group' AND room_type <> 'group') OR NOT EXISTS (
      SELECT 1 FROM public.proyecto p WHERE p.id_proyecto = project_id AND p.id_creador = actor_id
    ) THEN
      RAISE EXCEPTION 'Group administration denied' USING ERRCODE = '42501';
    END IF;
    IF operation = 'chat_deactivate_group' THEN
      UPDATE public.chat_conversacion c SET activo = false WHERE c.id_chat = room_id;
      RETURN NEXT jsonb_build_object('id_chat', room_id::text, 'activo', false);
      RETURN;
    END IF;

    group_name := btrim(args->>1);
    IF group_name IS NULL OR char_length(group_name) NOT BETWEEN 3 AND 60 OR
      jsonb_typeof(args->2) IS DISTINCT FROM 'array' THEN
      RAISE EXCEPTION 'Invalid group name or participants' USING ERRCODE = '22023';
    END IF;
    SELECT array_agg(DISTINCT member.value::bigint) INTO selected
      FROM jsonb_array_elements_text(args->2) member;
    IF coalesce(cardinality(selected), 0) < 3 OR NOT (actor_id = ANY(selected)) OR EXISTS (
      SELECT 1 FROM unnest(selected) member(id)
      WHERE member.id IS NULL OR NOT metacore_chat.project_member(project_id, member.id)
    ) THEN
      RAISE EXCEPTION 'Invalid group membership' USING ERRCODE = '22023';
    END IF;

    IF operation = 'chat_create_group' THEN
      INSERT INTO public.chat_conversacion (id_proyecto, tipo, nombre, id_creador, fecha_creacion, activo)
      VALUES (project_id, 'group', group_name, creator, now(), true) RETURNING id_chat INTO room_id;
    ELSE
      UPDATE public.chat_conversacion c SET nombre = group_name WHERE c.id_chat = room_id;
      UPDATE public.chat_participante m SET activo = false
      WHERE m.id_chats = room_id AND m.activo AND NOT (m.id_usuario = ANY(selected));
    END IF;

    -- Reuse the latest membership row for a returning participant.
    UPDATE public.chat_participante m SET activo = true, fecha_union = now()
    WHERE m.id_chat_participante IN (
      SELECT DISTINCT ON (prior.id_usuario) prior.id_chat_participante
      FROM public.chat_participante prior
      WHERE prior.id_chats = room_id AND prior.id_usuario = ANY(selected) AND NOT EXISTS (
        SELECT 1 FROM public.chat_participante existing
        WHERE existing.id_chats = room_id AND existing.id_usuario = prior.id_usuario AND existing.activo
      )
      ORDER BY prior.id_usuario, prior.id_chat_participante DESC
    );
    INSERT INTO public.chat_participante (id_chats, id_usuario, fecha_union, activo)
    SELECT room_id, member.id, now(), true FROM unnest(selected) member(id)
    WHERE NOT EXISTS (
      SELECT 1 FROM public.chat_participante m WHERE m.id_chats = room_id AND m.id_usuario = member.id
    );
    RETURN NEXT metacore_chat.room_payload(room_id);
    RETURN;
  END IF;

  IF operation = 'chat_list_participants' THEN
    RETURN QUERY SELECT jsonb_build_object('id_chat', room_id::text,
      'id_usuario', u.id_usuario::text, 'nombre_usuario', u.nombre_usuario,
      'rol', CASE WHEN p.id_creador = u.id_usuario THEN 'Líder' ELSE 'Integrante' END)
    FROM public.chat_participante m JOIN public.usuario u ON u.id_usuario = m.id_usuario
    JOIN public.proyecto p ON p.id_proyecto = project_id
    WHERE m.id_chats = room_id AND m.activo AND metacore_chat.room_allowed(room_id, actor_id)
    ORDER BY u.nombre_usuario, u.id_usuario;
  ELSIF operation = 'chat_list_messages' THEN
    RETURN QUERY SELECT metacore_chat.message_payload(m)
    FROM public.chat_mensaje m WHERE m.id_chat = room_id
      AND metacore_chat.room_allowed(room_id, actor_id) ORDER BY m.fecha_envio, m.id_mensaje;
  ELSIF operation = 'chat_prepare_message' THEN
    body := regexp_replace(args->>1, '^[[:space:]]+|[[:space:]]+$', '', 'g');
    IF body IS NULL OR char_length(body) NOT BETWEEN 1 AND 1000 THEN
      RAISE EXCEPTION 'Invalid message content' USING ERRCODE = '22023';
    END IF;
    INSERT INTO metacore_chat.message_request (actor, room, content)
    VALUES (actor_id, room_id, body) RETURNING * INTO request;
    RETURN NEXT jsonb_build_object('token', request.token);
  ELSIF operation = 'chat_send_message' THEN
    SELECT r.* INTO request FROM metacore_chat.message_request r
    WHERE r.token = (args->>1)::uuid AND r.actor = actor_id AND r.room = room_id FOR UPDATE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Message request denied' USING ERRCODE = '42501';
    END IF;
    IF request.message_id IS NULL THEN
      INSERT INTO public.chat_mensaje (id_chat, id_usuario_emisor, contenido, fecha_envio)
      VALUES (room_id, actor_id, request.content, now()) RETURNING * INTO message;
      UPDATE metacore_chat.message_request r SET content = NULL, message_id = message.id_mensaje
      WHERE r.token = request.token;
    ELSE
      SELECT m.* INTO STRICT message FROM public.chat_mensaje m WHERE m.id_mensaje = request.message_id;
    END IF;
    RETURN NEXT metacore_chat.message_payload(message);
  ELSE
    RAISE EXCEPTION 'Unknown chat operation' USING ERRCODE = '22023';
  END IF;
END;
$$;

REVOKE ALL ON ALL FUNCTIONS IN SCHEMA metacore_chat FROM PUBLIC;
REVOKE ALL ON ALL TABLES IN SCHEMA metacore_chat FROM PUBLIC;
COMMIT;
