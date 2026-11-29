import { AppScrollView } from '@/core/components/ui/app-scroll-view';
import { ChatAvatar, ChatBackTitle, ChatButton, ChatPanel } from '@/features/collaboration/presentation/components/ChatUI';
import { useCollaboration } from '@/features/collaboration/presentation/context/CollaborationContext';
import { useAuth } from '@/features/auth/presentation/hooks/useAuth';
import { BackgroundGradients } from '@/theme/theme';
import { useTheme, useThemeSettings } from '@/theme/useTheme';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@/navigation/types';
import { SymbolView } from 'expo-symbols';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

export default function GroupEditorScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList, 'CrearGrupo'>>();
  const route = useRoute<RouteProp<RootStackParamList, 'CrearGrupo'>>();
  const { projectId, roomId } = route.params;
  const theme = useTheme();
  const { isDark } = useThemeSettings();
  const { idUsuario } = useAuth();
  const currentUserId = idUsuario === null ? '' : String(idUsuario);
  const {
    rooms, projectFor, loadProject, membersFor,
    canAccessProject, createGroup, updateGroup,
  } = useCollaboration();
  const [loadStatus, setLoadStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [loadError, setLoadError] = useState('');
  const [reloadCount, setReloadCount] = useState(0);

  // Refresca integrantes y permisos al entrar en el editor.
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
  const editRoom = roomId ? rooms.find(item => item.id === roomId && item.projectId === projectId && item.type === 'group') : null;
  const isLeader = loadStatus === 'ready' && !!project &&
    project.leaderId === currentUserId && canAccessProject(projectId);
  const members = isLeader ? membersFor(projectId) : [];
  const candidates = members.filter(member => member.id !== project?.leaderId);
  const leader = members.find(member => member.id === currentUserId);
  const [name, setName] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [error, setError] = useState('');

  // Inicializa los campos cuando se abre un grupo existente.
  useEffect(() => {
    setName(editRoom?.name ?? '');
    setSelected(editRoom?.members.filter(id => id !== project?.leaderId) ?? []);
    setError('');
  }, [editRoom?.id, project?.leaderId]);

  // Descarta selecciones de integrantes que ya no pertenecen al proyecto.
  useEffect(() => {
    if (loadStatus !== 'ready') return;
    const available = new Set(project?.members.map(member => member.id) ?? []);
    setSelected(current => current.filter(id =>
      id !== project?.leaderId && available.has(id)
    ));
  }, [loadStatus, project?.members, project?.leaderId]);

  function toggleMember(id: string) {
    setError('');
    setSelected(current => current.includes(id)
      ? current.filter(value => value !== id)
      : [...current, id]);
  }

  function saveGroup() {
    if (!project || !isLeader || (roomId && !editRoom)) return;
    const result = editRoom
      ? updateGroup(editRoom.id, name, selected)
      : createGroup(project.id, name, selected);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    navigation.replace('ChatRoom', { projectId, roomId: result.roomId });
  }

  if (loadStatus !== 'ready' || !isLeader || (roomId && !editRoom)) {
    return (
      <LinearGradient colors={BackgroundGradients[isDark ? 'dark' : 'light']}
        locations={[0, 0.24, 0.6, 1]} style={{ flex: 1 }}>
        <View style={styles.stateContainer}>
          <ChatBackTitle title={roomId ? 'Editar grupo' : 'Crear grupo'}
            onBack={() => navigation.replace('ChatsProyecto', { projectId })} />

          {loadStatus === 'loading' ? (
            <View style={styles.stateRow}>
              <ActivityIndicator color={theme.primary} />
              <Text style={{ color: theme.textSecondary }}>Cargando integrantes...</Text>
            </View>
          ) : (
            <>
              <Text accessibilityRole="alert" style={{ color: theme.text }}>
                {loadStatus === 'error'
                  ? loadError
                  : isLeader
                    ? 'El grupo solicitado no existe.'
                    : 'Solo el líder del proyecto puede crear o editar grupos.'}
              </Text>
              <ChatButton label="Reintentar"
                onPress={() => setReloadCount(value => value + 1)} />
              <ChatButton label="Volver a chats" secondary
                onPress={() => navigation.replace('ChatsProyecto', { projectId })} />
            </>
          )}
        </View>
      </LinearGradient>
    );
  }

  return (
    <LinearGradient colors={BackgroundGradients[isDark ? 'dark' : 'light']}
      locations={[0, 0.24, 0.6, 1]} style={{ flex: 1 }}>
      <AppScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.scroll}>
        <View style={styles.content}>
          <ChatBackTitle title={editRoom ? 'Editar grupo' : 'Crear grupo'}
            onBack={() => navigation.replace('ChatsProyecto', { projectId })} />
          <Text style={{ color: theme.textSecondary, fontSize: 13, lineHeight: 20 }}>
            Elige a los integrantes de {project?.name}. El líder estará siempre incluido.
          </Text>

          <ChatPanel>
            <Text style={[styles.label, { color: theme.text }]}>Nombre del chat grupal</Text>
            <TextInput value={name} onChangeText={value => { setName(value); setError(''); }}
              maxLength={60} placeholder="Ej.: Diseño del prototipo"
              placeholderTextColor={theme.textSecondary}
              accessibilityLabel="Nombre del grupo"
              style={[styles.input, { backgroundColor: theme.inputBackground,
                borderColor: theme.border, color: theme.text }]} />
            <Text style={{ color: theme.textSecondary, fontSize: 11 }}>{name.length}/60 caracteres</Text>
          </ChatPanel>

          <ChatPanel>
            <Text style={[styles.label, { color: theme.text }]}>Integrantes seleccionados</Text>
            <View style={styles.selectHeader}>
              <Text style={{ color: theme.primary, fontWeight: '700' }}>
                {selected.length + 1} de {members.length} · Mínimo 3
              </Text>
              <Pressable accessibilityRole="button"
                onPress={() => setSelected(selected.length === candidates.length
                  ? [] : candidates.map(member => member.id))}>
                <Text style={{ color: theme.primary, fontWeight: '600', fontSize: 12 }}>
                  {selected.length === candidates.length ? 'Quitar todos' : 'Seleccionar todos'}
                </Text>
              </Pressable>
            </View>
            <View style={styles.memberRow}>
              <ChatAvatar name={leader?.name ?? 'Líder del proyecto'} size={44} />
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={{ color: theme.text, fontWeight: '700' }}>
                  {leader?.name ?? 'Líder del proyecto'}
                </Text>
                <Text style={{ color: theme.textSecondary, fontSize: 12 }}>Líder · Obligatorio</Text>
              </View>
              <SymbolView name={{ ios: 'checkmark.circle.fill', android: 'check_circle', web: 'check_circle' }}
                size={24} tintColor={theme.primary} />
            </View>
            {candidates.map(member => {
              const checked = selected.includes(member.id);
              return (
                <Pressable accessibilityRole="checkbox" accessibilityState={{ checked }}
                  accessibilityLabel={`Incluir a ${member.name}`} key={member.id}
                  onPress={() => toggleMember(member.id)} style={styles.memberRow}>
                  <ChatAvatar name={member.name} size={44} />
                  <View style={{ flex: 1, gap: 4 }}>
                    <Text style={{ color: theme.text, fontWeight: '600' }}>{member.name}</Text>
                    <Text style={{ color: theme.textSecondary, fontSize: 12 }}>{member.role}</Text>
                  </View>
                  <SymbolView name={{ ios: checked ? 'checkmark.circle.fill' : 'circle',
                    android: checked ? 'check_circle' : 'radio_button_unchecked',
                    web: checked ? 'check_circle' : 'radio_button_unchecked' }}
                    size={24} tintColor={checked ? theme.primary : theme.icon} />
                </Pressable>
              );
            })}
          </ChatPanel>

          {members.length < 3 && (
            <Text style={{ color: theme.textSecondary, lineHeight: 19 }}>
              Este proyecto aún no tiene suficientes integrantes. Debes contar con al menos 2 personas además del líder.
            </Text>
          )}
          {!!error && <Text accessibilityRole="alert" style={{ color: theme.danger }}>{error}</Text>}
          <View style={styles.actions}>
            <View style={{ flex: 1 }}>
              <ChatButton label="Cancelar" secondary onPress={() => navigation.goBack()} />
            </View>
            <View style={{ flex: 1 }}>
              <ChatButton label={editRoom ? 'Guardar cambios' : 'Crear grupo'} onPress={saveGroup}
                disabled={selected.length < 2 || members.length < 3 || name.trim().length < 3} />
            </View>
          </View>
        </View>
      </AppScrollView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  stateContainer: { width: '100%', maxWidth: 640, alignSelf: 'center',
    paddingHorizontal: 24, paddingTop: 18, gap: 18 },
  stateRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  scroll: { alignItems: 'center', paddingBottom: 36 },
  content: { width: '100%', maxWidth: 640, paddingHorizontal: 24, paddingTop: 18, gap: 20 },
  label: { fontSize: 15, fontWeight: '700' },
  selectHeader: { flexDirection: 'row', justifyContent: 'space-between', gap: 10, alignItems: 'center' },
  input: { borderWidth: 1, borderRadius: 16, minHeight: 52, paddingHorizontal: 14, fontSize: 14 },
  memberRow: { flexDirection: 'row', gap: 12, alignItems: 'center', paddingVertical: 8 },
  actions: { flexDirection: 'row', gap: 12 },
});

