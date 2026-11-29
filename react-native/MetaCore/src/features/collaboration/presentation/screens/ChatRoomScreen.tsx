
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@/navigation/types';
import { SymbolView } from 'expo-symbols';
import { useCallback, useMemo, useRef, useState } from 'react';

import {
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';

import { BackgroundGradients } from '@/theme/theme';
import { useTheme, useThemeSettings } from '@/theme/useTheme';

import { useAuth } from '@/features/auth/presentation/hooks/useAuth';

import {
    ChatAvatar,
    ChatBackTitle,
    ChatButton,
} from '@/features/collaboration/presentation/components/ChatUI';

import { useCollaboration } from '@/features/collaboration/presentation/context/CollaborationContext';

export default function ConversationScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList, 'ChatRoom'>>();
  const route = useRoute<RouteProp<RootStackParamList, 'ChatRoom'>>();
  const { projectId, roomId } = route.params;

  const theme = useTheme();
  const { isDark } = useThemeSettings();

  const { idUsuario } = useAuth();
  const currentUserId = idUsuario === null ? '' : String(idUsuario);

  const {
    rooms,
    messages,
    projectFor,
    loadProject,
    membersFor,
    sendMessage,
    canAccessProject,
  } = useCollaboration();

  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const [loadError, setLoadError] = useState('');
  const [loadStatus, setLoadStatus] =
    useState<'loading' | 'ready' | 'error'>('loading');
  const [reloadCount, setReloadCount] = useState(0);

  const listRef = useRef<ScrollView>(null);

  // Conserva la lista anterior cuando volvemos desde ella.
  function backToChats() {
    const state = navigation.getState();
    const previous = state.routes[state.index - 1];

    if (previous?.name === 'ChatsProyecto') {
      navigation.goBack();
    } else {
      navigation.replace('ChatsProyecto', { projectId });
    }
  }

  // Actualiza los integrantes cuando se abre la conversación.
  useFocusEffect(useCallback(() => {
    let active = true;
    setLoadStatus('loading');
    setLoadError('');

    void loadProject(projectId)
      .then(() => {
        if (active) setLoadStatus('ready');
      })
      .catch(caught => {
        if (!active) return;
        setLoadError(caught instanceof Error
          ? caught.message
          : 'No se pudo consultar el proyecto.');
        setLoadStatus('error');
      });

    return () => { active = false; };
  }, [loadProject, projectId, reloadCount]));

  const project = projectFor(projectId);

  const room = rooms.find(
    (item) =>
      item.id === roomId &&
      item.projectId === projectId,
  );

  // Diagnóstico temporal: identifica exactamente qué condición impide entrar.
  const roomMembership = room?.members.includes(currentUserId) ?? false;
  const projectPermission = canAccessProject(projectId);
  const projectRoomsCount = rooms.filter(item => item.projectId === projectId).length;

  const accessReason = !project
    ? 'No se encontró el proyecto en el contexto de chats.'
    : !room
      ? 'La conversación no está disponible entre los chats locales.'
      : !roomMembership
        ? 'Tu usuario no figura como participante de esta conversación.'
        : !projectPermission
          ? 'Tu usuario no tiene acceso al proyecto en el contexto.'
          : 'No fue posible abrir esta conversación.';

  // Verificamos que el usuario pertenezca al chat.
  const allowed =
    loadStatus === 'ready' &&
    !!project &&
    !!room &&
    roomMembership &&
    projectPermission;

  const members = project
    ? membersFor(projectId)
    : [];

  // Ordenamos los mensajes de la conversación.
  const roomMessages = useMemo(
    () =>
      messages
        .filter((message) => message.roomId === roomId)
        .sort((a, b) =>
          a.sentAt.localeCompare(b.sentAt),
        ),
    [messages, roomId],
  );

  const isLeader = project?.leaderId === currentUserId;

  // Obtenemos el nombre del destinatario en chats privados.
  const peer =
    room?.type === 'private'
      ? members.find(
          (member) =>
            member.id ===
            room.members.find(
              (id) => id !== currentUserId,
            ),
        )
      : null;

  const title =
    room?.type === 'private'
      ? peer?.name ?? room?.name
      : room?.name;

  // Envía un mensaje al almacenamiento actual del contexto.
  function submit() {
    if (!room || !allowed) return;

    const result = sendMessage(room.id, draft);

    if (result.ok) {
      setDraft('');
      setError('');
    } else {
      setError(result.message);
    }
  }

  // Impedimos acceder a conversaciones no autorizadas.
  if (loadStatus !== 'ready' || !allowed || !room) {
    return (
      <LinearGradient
        colors={BackgroundGradients[isDark ? 'dark' : 'light']}
        locations={[0, 0.24, 0.6, 1]}
        style={{ flex: 1 }}
      >
        <View style={styles.stateContainer}>
          <ChatBackTitle
            title="CHAT PRUEBA"
            onBack={backToChats}
          />

          {loadStatus === 'loading' ? (
            <View style={styles.stateRow}>
              <ActivityIndicator color={theme.primary} />
              <Text style={{ color: theme.textSecondary }}>
                Cargando conversación...
              </Text>
            </View>
          ) : (
            <>
              <Text accessibilityRole="alert" style={{ color: theme.text }}>
                {loadStatus === 'error'
                  ? loadError
                  : accessReason}
              </Text>
              <View style={[
                styles.debugPanel,
                {
                  backgroundColor: theme.card,
                  borderColor: theme.border,
                },
              ]}>
                <Text style={{ color: theme.text, fontWeight: '700' }}>
                  Diagnóstico temporal del chat
                </Text>
                <Text style={{ color: theme.textSecondary, lineHeight: 22 }}>
                  {`Carga: ${loadStatus}\n`}
                  {`Usuario identificado: ${currentUserId ? 'Sí' : 'No'}\n`}
                  {`Proyecto encontrado: ${project ? 'Sí' : 'No'}\n`}
                  {`Conversación encontrada: ${room ? 'Sí' : 'No'}\n`}
                  {`Usuario en conversación: ${roomMembership ? 'Sí' : 'No'}\n`}
                  {`Acceso al proyecto: ${projectPermission ? 'Sí' : 'No'}\n`}
                  {`Chats locales: ${rooms.length}\n`}
                  {`Chats de este proyecto: ${projectRoomsCount}`}
                  {loadError ? `\nError de carga: ${loadError}` : ''}
                </Text>
              </View>
              <ChatButton
                label="Reintentar"
                onPress={() => {
                  setError('');
                  setReloadCount(value => value + 1);
                }}
              />
              <ChatButton
                label="Volver a chats"
                secondary
                onPress={backToChats}
              />
            </>
          )}
        </View>
      </LinearGradient>
    );
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={
        Platform.OS === 'ios'
          ? 'padding'
          : undefined
      }
    >
      <LinearGradient
        colors={
          BackgroundGradients[
            isDark ? 'dark' : 'light'
          ]
        }
        locations={[0, 0.24, 0.6, 1]}
        style={{ flex: 1 }}
      >
        {/* Cabecera de la conversación */}
        <View style={styles.header}>
          <View style={styles.titleWithBoard}>
            <View style={{ flex: 1 }}>
              <ChatBackTitle
                title={title ?? 'Chat'}
                onBack={backToChats}
              />
            </View>

            {/* El tablero solo aparece en chats grupales. */}
            {room.type === 'group' && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Abrir tablero de ideas"
                onPress={() =>
                  navigation.push('Tablero', {
                      projectId,
                      roomId: room.id,
                    })
                }
                style={[
                  styles.boardButton,
                  {
                    backgroundColor: theme.primary,
                  },
                ]}
              >
                {/* Nuevo icono de presentación */}
                <SymbolView
                  name={{
                    ios: 'display',
                    android: 'present_to_all',
                    web: 'present_to_all',
                  }}
                  size={29}
                  tintColor={theme.onPrimary}
                />
              </Pressable>
            )}
          </View>

          {/* Información del chat */}
          <View style={styles.subtitleRow}>
            <ChatAvatar
              name={title ?? '?'}
              group={room.type === 'group'}
              size={37}
            />

            <View style={{ flex: 1, gap: 2 }}>
              <Text
                style={{
                  color: theme.textSecondary,
                  fontSize: 12,
                }}
              >
                {room.type === 'group'
                  ? `${room.members.length} integrantes`
                  : 'Chat privado'}{' '}
                · {project?.name}
              </Text>
            </View>

            {/* Solo el líder puede administrar el grupo. */}
            {room.type === 'group' && isLeader && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Editar grupo"
                onPress={() =>
                  navigation.push('CrearGrupo', {
                      projectId,
                      roomId,
                    })
                }
                style={styles.editButton}
              >
                <SymbolView
                  name={{
                    ios: 'pencil',
                    android: 'edit',
                    web: 'edit',
                  }}
                  tintColor={theme.primary}
                  size={22}
                />
              </Pressable>
            )}
          </View>
        </View>

        {/* Historial de mensajes */}
        <ScrollView
          ref={listRef}
          style={{ flex: 1 }}
          contentContainerStyle={styles.messages}
          showsVerticalScrollIndicator={false}
          onContentSizeChange={() =>
            listRef.current?.scrollToEnd({
              animated: true,
            })
          }
        >
          {roomMessages.length === 0 && (
            <Text
              style={{
                color: theme.textSecondary,
                textAlign: 'center',
                marginTop: 50,
              }}
            >
              Todavía no hay mensajes. ¡Inicia la conversación!
            </Text>
          )}

          {roomMessages.map((message) => {
            const mine =
              message.senderId === currentUserId;

            const sender =
              members.find(
                (member) =>
                  member.id === message.senderId,
              )?.name ?? 'Integrante';

            const time = new Date(
              message.sentAt,
            ).toLocaleTimeString('es-CO', {
              hour: '2-digit',
              minute: '2-digit',
            });

            return (
              <View
                key={message.id}
                style={[
                  styles.messageRow,
                  {
                    justifyContent: mine
                      ? 'flex-end'
                      : 'flex-start',
                  },
                ]}
              >
                <View
                  style={[
                    styles.bubble,
                    {
                      backgroundColor: mine
                        ? theme.primary
                        : theme.card,

                      borderColor: mine
                        ? theme.primary
                        : theme.border,
                    },
                  ]}
                >
                  {room.type === 'group' && !mine && (
                    <Text
                      style={{
                        color: theme.primary,
                        fontSize: 11,
                        fontWeight: '700',
                      }}
                    >
                      {sender}
                    </Text>
                  )}

                  <Text
                    style={{
                      color: mine
                        ? theme.onPrimary
                        : theme.text,
                      fontSize: 14,
                      lineHeight: 21,
                    }}
                  >
                    {message.text}
                  </Text>

                  <Text
                    style={{
                      color: mine
                        ? theme.onPrimary
                        : theme.textSecondary,
                      opacity: 0.78,
                      alignSelf: 'flex-end',
                      fontSize: 10,
                    }}
                  >
                    {time}
                  </Text>
                </View>
              </View>
            );
          })}
        </ScrollView>

        {/* Mensajes de error */}
        {!!error && (
          <Text
            accessibilityRole="alert"
            style={{
              color: theme.danger,
              paddingHorizontal: 20,
            }}
          >
            {error}
          </Text>
        )}

        {/* Campo para enviar mensajes */}
        <View
          style={[
            styles.composer,
            {
              backgroundColor: theme.card,
              borderTopColor: theme.border,
            },
          ]}
        >
          <TextInput
            value={draft}
            onChangeText={setDraft}
            maxLength={1000}
            multiline
            placeholder="Escribe un mensaje..."
            placeholderTextColor={theme.textSecondary}
            accessibilityLabel="Mensaje"
            style={[
              styles.input,
              {
                backgroundColor:
                  theme.inputBackground,
                borderColor: theme.border,
                color: theme.text,
              },
            ]}
          />

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Enviar mensaje"
            disabled={!draft.trim()}
            onPress={submit}
            style={[
              styles.sendButton,
              {
                backgroundColor: draft.trim()
                  ? theme.primary
                  : theme.backgroundSelected,
              },
            ]}
          >
            <SymbolView
              name={{
                ios: 'arrow.up',
                android: 'arrow_upward',
                web: 'arrow_upward',
              }}
              size={22}
              tintColor={
                draft.trim()
                  ? theme.onPrimary
                  : theme.icon
              }
            />
          </Pressable>
        </View>
      </LinearGradient>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  stateContainer: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    paddingHorizontal: 24,
    paddingTop: 18,
    gap: 18,
  },

  stateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  debugPanel: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    gap: 8,
  },

  titleWithBoard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },

  // Botón circular del tablero colaborativo.
  boardButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#2454DE',
    shadowOffset: {
      width: 0,
      height: 3,
    },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 3,
  },

  header: {
    paddingHorizontal: 22,
    paddingTop: 10,
    paddingBottom: 14,
    gap: 8,
  },

  subtitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },

  editButton: {
    padding: 9,
  },

  messages: {
    paddingHorizontal: 18,
    paddingVertical: 20,
    gap: 13,
    flexGrow: 1,
  },

  messageRow: {
    flexDirection: 'row',
  },

  bubble: {
    borderWidth: 1,
    padding: 12,
    borderRadius: 20,
    gap: 6,
    maxWidth: '84%',
  },

  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 10,
    borderTopWidth: 1,
  },

  input: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 11,
    maxHeight: 110,
    fontSize: 14,
  },

  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

