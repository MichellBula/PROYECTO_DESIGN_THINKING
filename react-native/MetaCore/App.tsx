import '@/global.css';
import { useEffect, useMemo, useState } from 'react';

import {
  DarkTheme,
  DefaultTheme,
  NavigationContainer,
  StackActions,
} from '@react-navigation/native';

import * as SplashScreen from 'expo-splash-screen';

import { useAuth } from '@/features/auth/presentation/hooks/useAuth';
import LoginScreen from '@/features/auth/presentation/screens/LoginScreen';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AnimatedSplashOverlay } from '@/core/components/animated-icon';
import { AppHeader } from '@/core/components/navigation/app-header';
import { BottomNavigation } from '@/core/components/navigation/bottom-navigation';
import { SesionProvider } from '@/features/auth/presentation/context/SesionContext';

import {
  MetaCoreThemeProvider,
  useAppThemeContext,
} from '@/theme/ThemeContext';

import { DemoProjectsProvider } from '@/features/projects/presentation/context/ProjectsContext';

import { CollaborationProvider } from '@/features/collaboration/presentation/context/CollaborationContext';

import { DIProvider, useDI } from '@/core/di/DIProvider';
import { appContainer } from '@/core/di/appContainer';
import { TOKENS } from '@/core/di/tokens';

import RootNavigator from '@/navigation/RootNavigator';
import { navigationRef } from '@/navigation/navigationRef';

void SplashScreen.preventAutoHideAsync();

function AppContent() {
  const { colors, isDark } = useAppThemeContext();

  const [currentRoute, setCurrentRoute] = useState('');

  const navigationTheme = useMemo(() => {
    const base = isDark ? DarkTheme : DefaultTheme;

    return {
      ...base,
      colors: {
        ...base.colors,
        primary: colors.primary,
        background: colors.background,
        card: colors.card,
        text: colors.text,
        border: colors.border,
        notification: colors.accent,
      },
    };
  }, [colors, isDark]);

  function updateCurrentRoute() {
    setCurrentRoute(
      navigationRef.getCurrentRoute()?.name ?? ''
    );
  }

  const showExtraBottomNavigation = [
    'Configuracion',
    'Solicitudes',
    'MiProyectoDetalle',
  ].includes(currentRoute);

  return (
    <NavigationContainer
      ref={navigationRef}
      theme={navigationTheme}
      onReady={updateCurrentRoute}
      onStateChange={updateCurrentRoute}
    >
      <StatusBar style={isDark ? 'light' : 'dark'} />

      <View
        style={{
          flex: 1,
          backgroundColor: colors.background,
        }}
      >
        <AppHeader />

        <RootNavigator />

        {showExtraBottomNavigation && (
          <BottomNavigation
            onSelect={tab => {
              if (navigationRef.isReady()) {
                navigationRef.dispatch(
                  StackActions.popTo('MainTabs', {
                    screen: tab,
                  })
                );
              }
            }}
          />
        )}
      </View>

      <AnimatedSplashOverlay />
    </NavigationContainer>
  );
}


function AppSession() {
  const { estaAutenticado } = useAuth();

  useEffect(() => {
    void SplashScreen.hideAsync();
  }, []);

  if (!estaAutenticado) {
    return <LoginScreen />;
  }

  return <AppContent />;
}




function AppProviders() {
  const container = useDI();

  const authRepository = container.resolve(
    TOKENS.AuthRepository
  );

  const perfilRepository = container.resolve(
    TOKENS.PerfilRepository
  );

  const projectRepository = container.resolve(
    TOKENS.ProjectRepository
  );

  const chatRepository = container.resolve(
    TOKENS.ChatRepository
  );

  const boardRepository = container.resolve(
    TOKENS.BoardRepository
  );

  return (
    <SesionProvider
      authRepository={authRepository}
      buscarPerfilUsuario={idAutenticador =>
        perfilRepository.obtenerPorAutenticador(
          idAutenticador
        )
      }
    >
      <DemoProjectsProvider repository={projectRepository}>
        <CollaborationProvider
          demo
          chatRepository={chatRepository}
          projectRepository={container.resolve(TOKENS.MisProyectosRepository)}
          boardRepository={boardRepository}
        >
          <AppSession />
        </CollaborationProvider>
      </DemoProjectsProvider>
    </SesionProvider>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <DIProvider container={appContainer}>
        <MetaCoreThemeProvider>
          <AppProviders />
        </MetaCoreThemeProvider>
      </DIProvider>
    </SafeAreaProvider>
  );
}
