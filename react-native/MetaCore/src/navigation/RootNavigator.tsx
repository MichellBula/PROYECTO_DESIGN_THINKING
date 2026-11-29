import { createNativeStackNavigator } from '@react-navigation/native-stack';

import MainTabNavigator from './MainTabNavigator';
import type { RootStackParamList } from './types';

import MiProyectoDetalleScreen from '@/features/projects/presentation/screens/MiProyectoDetalleScreen';
import PostularScreen from '@/features/projects/presentation/screens/PostularScreen';
import ProyectoDetalleScreen from '@/features/projects/presentation/screens/ProyectoDetalleScreen';
import SolicitudesScreen from '@/features/projects/presentation/screens/SolicitudesScreen';
import ConfiguracionScreen from '@/features/settings/presentation/screens/ConfiguracionScreen';

import ChatRoomScreen from '@/features/collaboration/presentation/screens/ChatRoomScreen';
import ChatsProyectoScreen from '@/features/collaboration/presentation/screens/ChatsProyectoScreen';
import CrearGrupoScreen from '@/features/collaboration/presentation/screens/CrearGrupoScreen';

import TableroScreen from '@/features/board/presentation/screens/TableroScreen';

import EventosScreen from '@/features/evento/presentation/screens/EventosScreen';

const Stack =
  createNativeStackNavigator<RootStackParamList>();

export default function RootNavigator() {
  return (
    <Stack.Navigator
      initialRouteName="MainTabs"
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen
        name="MainTabs"
        component={MainTabNavigator}
      />

      <Stack.Screen
        name="Configuracion"
        component={ConfiguracionScreen}
      />

      <Stack.Screen
        name="Solicitudes"
        component={SolicitudesScreen}
      />

      <Stack.Screen
        name="ProyectoDetalle"
        component={ProyectoDetalleScreen}
      />

      <Stack.Screen
        name="MiProyectoDetalle"
        component={MiProyectoDetalleScreen}
      />

      <Stack.Screen
        name="Postular"
        component={PostularScreen}
      />

      <Stack.Screen
        name="ChatsProyecto"
        component={ChatsProyectoScreen}
      />

      <Stack.Screen
        name="CrearGrupo"
        component={CrearGrupoScreen}
      />

      <Stack.Screen
        name="ChatRoom"
        component={ChatRoomScreen}
      />

      <Stack.Screen
        name="Tablero"
        component={TableroScreen}
      />

      <Stack.Screen
        name="EventosProyecto"
        component={EventosScreen}
      />
    </Stack.Navigator>
  );
}