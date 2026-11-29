import { LinearGradient } from 'expo-linear-gradient';

import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';


import { BackgroundGradients } from '@/theme/theme';


import { useHomeViewModel } from '@/features/home/presentation/viewmodels/useHomeViewModel';

import {
  useTheme,
  useThemeSettings,
} from '@/theme/useTheme';
import { AppScrollView } from '@/core/components/ui/app-scroll-view';
import { PostCard } from '../components/PostCard';
import { EventCard } from '../components/EventCard';

export default function HomeScreen() {

  const theme = useTheme();
  const { isDark } = useThemeSettings();

  const {
    userName,
    showAllEvents,
    posts,
    visibleEvents,
    loading,
    error,
    actionError,
    refresh,
    toggleEvents,
    toggleLike,
    addComment,
  } = useHomeViewModel();

  return (
    <LinearGradient
      colors={BackgroundGradients[isDark ? 'dark' : 'light']}
      locations={[0, 0.24, 0.6, 1]}
      style={styles.container}
    >
      <AppScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={() => {
              void refresh();
            }}
            tintColor={theme.primary}
            colors={[theme.primary]}
          />
        }
      >
        <View style={styles.content}>

          {/* Bienvenida */}

          <View style={styles.welcome}>
            <Text
              style={[
                styles.greeting,
                { color: theme.text },
              ]}
            >
              Hola, {userName.split(' ')[0]}!
            </Text>

            <Text
              style={[
                styles.subtitle,
                { color: theme.textSecondary },
              ]}
            >
              ¿Qué deseas hacer hoy?
            </Text>
          </View>

          {/* Estado de carga */}

          {loading && posts.length === 0 && (
            <ActivityIndicator
              size="large"
              color={theme.primary}
            />
          )}

          {/* Error al consultar Roble */}

          {error && (
            <View
              style={[
                styles.messageBox,
                {
                  backgroundColor: theme.card,
                  borderColor: theme.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.messageText,
                  { color: theme.text },
                ]}
              >
                {error}
              </Text>

              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  void refresh();
                }}
              >
                <Text
                  style={[
                    styles.seeAll,
                    { color: theme.primary },
                  ]}
                >
                  Reintentar
                </Text>
              </Pressable>
            </View>
          )}

          {/* Error de likes o comentarios */}

          {actionError && (
            <Text
              style={[
                styles.messageText,
                { color: theme.danger },
              ]}
            >
              {actionError}
            </Text>
          )}

          {/* Próximos eventos */}

          <View style={styles.sectionHeading}>
            <Text
              style={[
                styles.sectionTitle,
                { color: theme.text },
              ]}
            >
              Eventos próximos:
            </Text>

            <Pressable
              accessibilityRole="button"
              onPress={toggleEvents}
            >
              <Text
                style={[
                  styles.seeAll,
                  { color: theme.primary },
                ]}
              >
                {showAllEvents ? 'Ver menos' : 'Ver todos'}
              </Text>
            </Pressable>
          </View>

          <View
            style={[
              styles.eventsCard,
              {
                backgroundColor: theme.card,
                borderColor: theme.border,
              },
            ]}
          >
            {visibleEvents.map(event => (
              <EventCard
                key={event.id}
                event={event}
              />
            ))}

            {!loading && !error && visibleEvents.length === 0 && (
              <Text style={{ color: theme.textSecondary }}>
                No tienes eventos próximos registrados.
              </Text>
            )}
          </View>

          {/* Publicaciones */}

          <Text
            style={[
              styles.postsHeading,
              { color: theme.text },
            ]}
          >
            Publicaciones:
          </Text>

          {posts.map(post => (
            <PostCard
              key={post.id}
              post={post}
              onToggleLike={toggleLike}
              onAddComment={addComment}
            />
          ))}

          {!loading && !error && posts.length === 0 && (
            <Text style={{ color: theme.textSecondary }}>
              Aún no hay publicaciones en Roble.
            </Text>
          )}

        </View>
      </AppScrollView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({

  container: {
    flex: 1,
  },

  scrollView: {
    flex: 1,
  },

  scrollContent: {
    alignItems: 'center',
    paddingBottom: 24,
  },

  content: {
    width: '100%',
    maxWidth: 640,
    paddingHorizontal: 24,
    paddingTop: 16,
    gap: 20,
  },

  welcome: {
    gap: 5,
  },

  greeting: {
    fontSize: 32,
    lineHeight: 45,
    fontWeight: '700',
  },

  subtitle: {
    fontSize: 14,
    lineHeight: 20,
  },

  sectionHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  sectionTitle: {
    fontSize: 17,
    lineHeight: 24,
    fontWeight: '600',
  },

  seeAll: {
    fontSize: 12,
    fontWeight: '600',
  },

  eventsCard: {
    gap: 14,
    padding: 16,
    borderWidth: 1,
    borderRadius: 24,
    shadowColor: '#314D95',
    shadowOffset: {
      width: 0,
      height: 5,
    },
    shadowOpacity: 0.06,
    shadowRadius: 9,
    elevation: 2,
  },

  postsHeading: {
    fontSize: 18,
    lineHeight: 25,
    fontWeight: '700',
  },

  messageBox: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    gap: 10,
  },

  messageText: {
    fontSize: 13,
    lineHeight: 19,
  },

});