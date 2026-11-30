-- Save separately as chat_list_rooms
SELECT r.payload FROM metacore_chat.run('chat_list_rooms', jsonb_build_array($1::text)) AS r(payload);

-- Save separately as chat_list_messages
SELECT r.payload FROM metacore_chat.run('chat_list_messages', jsonb_build_array($1::text)) AS r(payload);

-- Save separately as chat_list_participants
SELECT r.payload FROM metacore_chat.run('chat_list_participants', jsonb_build_array($1::text)) AS r(payload);

-- Save separately as chat_open_private
SELECT r.payload FROM metacore_chat.run('chat_open_private', jsonb_build_array($1::text, $2::text)) AS r(payload);

-- Save separately as chat_create_group
SELECT r.payload FROM metacore_chat.run('chat_create_group', jsonb_build_array($1::text, $2::text, $3::jsonb)) AS r(payload);

-- Save separately as chat_update_group
SELECT r.payload FROM metacore_chat.run('chat_update_group', jsonb_build_array($1::text, $2::text, $3::jsonb)) AS r(payload);

-- Save separately as chat_deactivate_group
SELECT r.payload FROM metacore_chat.run('chat_deactivate_group', jsonb_build_array($1::text)) AS r(payload);

-- Save separately as chat_prepare_message
SELECT r.payload FROM metacore_chat.run('chat_prepare_message', jsonb_build_array($1::text, $2::text)) AS r(payload);

-- Save separately as chat_send_message
SELECT r.payload FROM metacore_chat.run('chat_send_message', jsonb_build_array($1::text, $2::text)) AS r(payload);
