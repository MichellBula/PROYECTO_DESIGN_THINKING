# Despliegue de chats en Roble

Las funciones SQL implementan ocho operaciones de producto. El envío usa dos pasos, por lo que hay nueve consultas guardadas. `roble-client` 3.11.0 proporciona CRUD por tabla y `executeQueryByName`; actualizar o eliminar por CRUD usa `_id`. El SDK ejecuta las consultas registradas con parámetros, pero no proporciona un mecanismo para instalar funciones, inyectar una identidad SQL verificada ni garantizar el aislamiento de las escrituras. La posibilidad de usar las consultas guardadas como transporte depende de la configuración del servidor de este contrato.

## Orden para Emanuel

1. Ejecutar `server/00_chat_preflight.sql` con acceso administrativo de solo lectura. Confirmar el esquema `public`, las claves personalizadas, la relación `chat_participante.id_chats`, `integrantes.id_usuario` y que `chat_conversacion.id_creador` represente `usuario.id_usuario`. Verificar que las inserciones que omiten `_id` e IDs personalizados funcionan con los generadores existentes, y revisar campos obligatorios administrados por Roble (por ejemplo `_owner`). Si los scripts de Emanuel se ejecutan manualmente, identificar primero cómo invocarlos desde las inserciones; el script de chat presupone defaults o triggers. Confirmar que los timestamps sin zona representan UTC y revisar datos previos con privados o participantes activos duplicados.
2. Aplicar `server/01_chat_operations.sql` mediante una conexión PostgreSQL administrativa al contrato. Ejecutarlo como un propietario de confianza, con los permisos de tablas y generadores requeridos. Crea un esquema de funciones y una tabla aislada de solicitudes de envío. Los defaults, UUID y claves de las tres tablas existentes se conservan.
3. Configurar un ejecutor de confianza y concederle únicamente acceso al punto de entrada mediante `psql -v chat_executor=NOMBRE_DEL_ROL -f server/03_chat_access.sql`. El rol no debe quedar disponible para llamadas SQL arbitrarias de usuarios. En cada transacción, el host verifica la sesión con Roble y ejecuta en la **misma conexión**, de forma parametrizada, `SELECT set_config('metacore.auth_uid', $1, true)` con el UID verificado, seguido de la operación, antes de confirmar o revertir la transacción. El UID se obtiene de la sesión y jamás de parámetros enviados por la app. Usar `READ COMMITTED`. Las funciones rechazan sesiones sin perfil único. El esquema y las funciones quedan cerrados a `PUBLIC`.
4. Bloquear en la API el acceso directo de usuarios a las tablas de chat y a SQL arbitrario con el rol ejecutor. Verificar que el usuario tampoco pueda suplantar `usuario.id_autenticador`, adjudicarse liderazgo ni cambiar su membresía fuera de los flujos autorizados. Estos campos son la base de la autorización. Revisar los permisos efectivos, incluyendo roles heredados y cualquier modo público de Roble.
5. Si Roble ofrece el ejecutor descrito, registrar por separado las consultas parametrizadas de `server/02_saved_queries.sql` con los nombres de sus comentarios. Probar en el contrato que los parámetros llegan en orden, que la API devuelve la columna JSONB `payload` como objeto y que `42501` se expone como una denegación. Si la consola solo admite lecturas o no permite establecer el UID verificado, usar un endpoint pequeño de servidor que valide la sesión contra Roble, ejecute el mismo paso 3 y devuelva la misma respuesta. En ese caso habrá que enlazar el cliente a ese transporte. Darle a la consulta un UID entregado por el cliente o conceder el rol ejecutor a un rol genérico de Roble rompería el modelo de seguridad.
6. Completar la prueba de aceptación con cuentas de prueba y habilitar `EXPO_PUBLIC_ROBLE_CHAT_ENABLED=true` solo después. No se ha desplegado en Roble desde este repositorio.

## Operaciones y parámetros

| Consulta | Parámetros ordenados | Resultado dentro de `payload` |
| --- | --- | --- |
| `chat_list_rooms` | proyecto | Conversaciones activas del usuario en ese proyecto |
| `chat_open_private` | proyecto, otro integrante | Una conversación reutilizada o creada bajo bloqueo transaccional |
| `chat_create_group` | proyecto, nombre, JSON de IDs | Grupo y participantes confirmados en la misma transacción |
| `chat_update_group` | conversación, nombre, JSON de IDs | Grupo con su membresía actualizada en la misma transacción |
| `chat_deactivate_group` | conversación | `id_chat` y `activo: false`; conserva el historial |
| `chat_list_messages` | conversación | Mensajes ordenados por fecha e ID |
| `chat_list_participants` | conversación | ID, nombre y rol básico de cada participante activo |
| `chat_prepare_message` | conversación, contenido | Token opaco vinculado a conversación, remitente y contenido |
| `chat_send_message` | conversación, token | El mensaje confirmado. Un reintento con el mismo token devuelve ese mensaje |

Los IDs viajan como cadenas decimales para conservar el rango completo de `int8`. El bloqueo para privados serializa aperturas dentro del mismo proyecto y requiere que todos los escritores usen la operación protegida. Las escrituras de un grupo y sus envíos se serializan por conversación. Las solicitudes confirmadas conservan el vínculo al mensaje; las pendientes contienen el texto hasta que se consumen. Definir la retención de solicitudes abandonadas antes de producción. El cliente guarda el token de un envío incierto en memoria durante la sesión.

## Prueba de aceptación

- Con dos sesiones A y B del mismo proyecto, lanzar dos aperturas privadas al mismo tiempo. Ambas deben devolver el mismo `id_chat`. A envía un mensaje, B lo recupera y responde, y A vuelve a consultar el historial tras reiniciar sesión.
- Forzar un reintento de envío con el mismo token y verificar que el ID del mensaje se conserva. Verificar que el token de A falla si lo usa B.
- Un tercer usuario del mismo proyecto ajeno al privado debe recibir una denegación al intentar leer mensajes o participantes por ID. Repetir la prueba usando la API CRUD directa y sin sesión.
- El líder crea un grupo con otros dos integrantes, cambia el nombre y sustituye a uno de ellos. El integrante retirado pierde acceso. Un integrante común no puede editar ni desactivar el grupo. Al desactivarlo, ningún integrante puede leerlo ni enviar mensajes y las filas históricas siguen en la base.
- Para verificar SQL localmente sin instalar dependencias de la app, desde MetaCore ejecutar `npm install --prefix .expo/chat-sql-check --no-save --no-package-lock @electric-sql/pglite` y luego `node __tests__/collaboration/chat-sql.integration.mjs .expo/chat-sql-check`. La prueba crea una base temporal, aplica el mismo SQL y ejercita el contrato. La concurrencia con dos conexiones se comprueba en la prueba de aceptación.
