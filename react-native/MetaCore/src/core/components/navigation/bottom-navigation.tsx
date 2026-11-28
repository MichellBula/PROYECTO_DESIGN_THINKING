import type { MainTabParamList } from '@/navigation/types';
import { useTheme } from '@/theme/useTheme';
import { LinearGradient } from 'expo-linear-gradient';
import { SymbolView } from 'expo-symbols';

import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';

type TabName = keyof MainTabParamList;

type BottomNavigationProps = {
  activeTab?: TabName;
  onSelect: (tab: TabName) => void;
};

type NavigationItemProps = {
  tab: TabName;
  label: string;
  icon: {
    ios: string;
    android: string;
    web: string;
  };
  activeTab?: TabName;
  onSelect: (tab: TabName) => void;
  compact?: boolean;
};

function NavigationItem({
  tab,
  label,
  icon,
  activeTab,
  onSelect,
  compact,
}: NavigationItemProps) {
  const theme = useTheme();

  const isActive = activeTab === tab;

  const color = isActive
    ? theme.primaryActive
    : theme.text;

  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: isActive }}
      onPress={() => onSelect(tab)}
      style={styles.tabItem}
    >
      <SymbolView
        name={icon as React.ComponentProps<typeof SymbolView>['name']}
        size={28}
        tintColor={color}
      />

      <Text
        numberOfLines={1}
        style={[
          styles.tabLabel,
          {
            color,
            fontSize: compact ? 10 : 12,
            fontWeight: isActive ? '700' : '500',
          },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

function CreateProjectButton({
  activeTab,
  onSelect,
}: BottomNavigationProps) {
  const theme = useTheme();

  const isActive = activeTab === 'CrearProyecto';

  return (
    <View style={styles.createContainer}>
      <Pressable
        accessibilityRole="tab"
        accessibilityLabel="Crear proyecto"
        accessibilityState={{ selected: isActive }}
        onPress={() => onSelect('CrearProyecto')}
      >
        <LinearGradient
          colors={[theme.accent, theme.primaryActive]}
          start={{ x: 0, y: 5 }}
          end={{ x: 0, y: 1 }}
          style={styles.createButton}
        >
          <Text style={styles.plusIcon}>+</Text>
        </LinearGradient>
      </Pressable>
    </View>
  );
}

export function BottomNavigation({
  activeTab,
  onSelect,
}: BottomNavigationProps) {
  const theme = useTheme();

  return (
    <SafeAreaView
      edges={['bottom']}
      style={{
        backgroundColor: theme.background,
      }}
    >
      <View
        style={[
          styles.navBar,
          {
            backgroundColor: theme.card,
            borderColor: theme.border,
          },
        ]}
      >
        <NavigationItem
          tab="Home"
          label="Inicio"
          icon={{
            ios: 'house',
            android: 'home',
            web: 'home',
          }}
          activeTab={activeTab}
          onSelect={onSelect}
        />

        <NavigationItem
          tab="Buscar"
          label="Buscar"
          icon={{
            ios: 'magnifyingglass',
            android: 'search',
            web: 'search',
          }}
          activeTab={activeTab}
          onSelect={onSelect}
        />

        <CreateProjectButton
          activeTab={activeTab}
          onSelect={onSelect}
        />

        <NavigationItem
          tab="MisProyectos"
          label="Mis proyectos"
          icon={{
            ios: 'person.3.fill',
            android: 'groups',
            web: 'groups',
          }}
          activeTab={activeTab}
          onSelect={onSelect}
          compact
        />

        <NavigationItem
          tab="Perfil"
          label="Mi perfil"
          icon={{
            ios: 'person.crop.circle',
            android: 'account_circle',
            web: 'account_circle',
          }}
          activeTab={activeTab}
          onSelect={onSelect}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  navBar: {
    height: 78,
    marginHorizontal: 16,
    marginTop: 8,
    marginBottom: 12,
    paddingHorizontal: 6,
    borderWidth: 1.5,
    borderRadius: 39,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#314D95',
    shadowOffset: { width: 0, height: 7 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 6,
  },

  tabItem: {
    flex: 1,
    minWidth: 0,
    height: 72,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },

  tabLabel: {
    textAlign: 'center',
  },

  createContainer: {
    flex: 1,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },

  createButton: {
    width: 60,
    height: 60,
    borderRadius: 33,
    alignItems: 'center',
    justifyContent: 'flex-start',
    shadowColor: '#314D95',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.18,
    shadowRadius: 9,
    elevation: 5,
  },

  plusIcon: {
    color: '#FFFFFF',
    fontSize: 60,
    lineHeight: 56,
    fontWeight: '500',
    textAlign: 'right',
  },
});