import {
  createNativeStackNavigator,
} from '@react-navigation/native-stack';

import MainTabNavigator from './MainTabNavigator';

import type { RootStackParamList } from './types';

// Proyectos

import MiProyectoDetalleScreen from '@/features/projects/presentation/screens/MiProyectoDetalleScreen';

import PostularScreen from '@/features/projects/presentation/screens/PostularScreen';

import ProyectoDetalleScreen from '@/features/projects/presentation/screens/ProyectoDetalleScreen';

import SolicitudesScreen from '@/features/projects/presentation/screens/SolicitudesScreen';

// Configuración

import ConfiguracionScreen from '@/features/settings/presentation/screens/ConfiguracionScreen';

// Chats

import ChatRoomScreen from '@/features/collaboration/presentation/screens/ChatRoomScreen';

import ChatsProyectoScreen from '@/features/collaboration/presentation/screens/ChatsProyectoScreen';

import CrearGrupoScreen from '@/features/collaboration/presentation/screens/CrearGrupoScreen';

// Tablero

import TableroScreen from '@/features/board/presentation/screens/TableroScreen';

// Eventos

import EventosScreen from '@/features/evento/presentation/screens/EventosScreen';

// Avances

import AvancesProyectoScreen from '@/features/avance/presentation/screens/AvancesProyectoScreen';

import EtapaDetalleScreen from '@/features/avance/presentation/screens/EtapaDetalleScreen';

import CrearAvanceScreen from '@/features/avance/presentation/screens/CrearAvanceScreen';

import AvanceExitosoScreen from '@/features/avance/presentation/screens/AvanceExitosoScreen';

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

      <Stack.Screen
        name="AvancesProyecto"
        component={AvancesProyectoScreen}
      />

      <Stack.Screen
        name="EtapaDetalle"
        component={EtapaDetalleScreen}
      />

      <Stack.Screen
        name="CrearAvance"
        component={CrearAvanceScreen}
      />

      <Stack.Screen
        name="AvanceExitoso"
        component={AvanceExitosoScreen}
      />
    </Stack.Navigator>
  );
}