-- psql -v chat_executor=NAME -f 03_chat_access.sql
-- Use a dedicated executor configured by the trusted host. Never grant to a public SDK role.
BEGIN;
GRANT USAGE ON SCHEMA metacore_chat TO :"chat_executor";
GRANT EXECUTE ON FUNCTION metacore_chat.run(text, jsonb) TO :"chat_executor";
COMMIT;
