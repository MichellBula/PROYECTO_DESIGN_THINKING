import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

import { BottomNavigation } from '@/core/components/navigation/bottom-navigation';

import HomeScreen from '@/features/home/presentation/screens/HomeScreen';

import BuscarScreen from '@/features/buscar/presentation/screens/BuscarScreen';

import CrearProyectoScreen from '@/features/create-project/presentation/screens/CrearProyectoScreen';

import MisProyectosScreen from '@/features/projects/presentation/screens/MisProyectosScreen';

import PerfilScreen from '@/features/profile/presentation/screens/PerfilScreen';

import type { MainTabParamList } from './types';

const Tab = createBottomTabNavigator<MainTabParamList>();

export default function MainTabNavigator() {
  return (
    <Tab.Navigator
      initialRouteName="Home"
      screenOptions={{
        headerShown: false,
      }}
      tabBar={({ state, navigation }) => (
        <BottomNavigation
          activeTab={
            state.routes[state.index].name as keyof MainTabParamList
          }
          onSelect={tab => {
            const targetRoute = state.routes.find(
              route => route.name === tab
            );

            if (!targetRoute) return;

            const event = navigation.emit({
              type: 'tabPress',
              target: targetRoute.key,
              canPreventDefault: true,
            });

            const isFocused =
              state.routes[state.index].name === tab;

            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(tab);
            }
          }}
        />
      )}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
      />

      <Tab.Screen
        name="Buscar"
        component={BuscarScreen}
      />

      <Tab.Screen
        name="CrearProyecto"
        component={CrearProyectoScreen}
      />

      <Tab.Screen
        name="MisProyectos"
        component={MisProyectosScreen}
      />

      <Tab.Screen
        name="Perfil"
        component={PerfilScreen}
      />
    </Tab.Navigator>
  );
}