-- Disposable database only. Identity/defaults here are fixtures for Emanuel's generators.
CREATE TABLE usuario (id_usuario bigint PRIMARY KEY, id_autenticador text UNIQUE, nombre_usuario text);
CREATE TABLE proyecto (id_proyecto bigint PRIMARY KEY, id_creador bigint REFERENCES usuario);
CREATE TABLE integrantes (id_proyecto bigint REFERENCES proyecto, id_usuario bigint REFERENCES usuario);
CREATE TABLE chat_conversacion (
  _id uuid NOT NULL DEFAULT gen_random_uuid(), id_chat bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  id_proyecto bigint REFERENCES proyecto, tipo text, nombre text, id_creador varchar,
  fecha_creacion timestamp, activo boolean
);
CREATE TABLE chat_participante (
  _id uuid NOT NULL DEFAULT gen_random_uuid(), id_chat_participante bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  id_chats bigint REFERENCES chat_conversacion, id_usuario bigint REFERENCES usuario, fecha_union timestamp, activo boolean
);
CREATE TABLE chat_mensaje (
  _id uuid NOT NULL DEFAULT gen_random_uuid(), id_mensaje bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  id_chat bigint REFERENCES chat_conversacion, id_usuario_emisor bigint REFERENCES usuario,
  contenido text, fecha_envio timestamp
);
INSERT INTO usuario VALUES (11,'uid-a','A'), (12,'uid-b','B'), (13,'uid-c','C'), (14,'uid-d','D'), (15,'uid-e','E');
INSERT INTO proyecto VALUES (7,11);
INSERT INTO integrantes VALUES (7,12), (7,13), (7,14);
CREATE ROLE chat_test_executor;
CREATE ROLE chat_test_outsider;
