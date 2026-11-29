import {
    Pressable,
    StyleSheet,
    Text,
    View,
} from 'react-native';

import { SymbolView } from 'expo-symbols';

import type {
    NativeStackScreenProps,
} from '@react-navigation/native-stack';

import type {
    RootStackParamList,
} from '@/navigation/types';

import { useTheme } from '@/theme/useTheme';

import {
    ProjectPanel,
} from '@/features/projects/presentation/components/ProjectUI';

import {
    AvancesLayout,
} from '../components/AvancesUI';

type Props = NativeStackScreenProps<
  RootStackParamList,
  'AvanceExitoso'
>;

export default function AvanceExitosoScreen({
  navigation,
  route,
}: Props) {
  const theme = useTheme();

  function cerrar() {
    if (navigation.canGoBack()) {
      navigation.goBack();

    } else {
      navigation.replace('EtapaDetalle', {
        idProyecto: route.params.idProyecto,
        idEtapa: route.params.idEtapa,
      });
    }
  }

  return (
    <AvancesLayout onBack={cerrar}>
      <ProjectPanel>
        <View style={styles.content}>

          <Pressable
            accessibilityRole="button"
            onPress={cerrar}
            style={styles.close}
          >
            <Text
              style={{
                color: theme.primary,
                fontSize: 13,
                fontWeight: '500',
              }}
            >
              Cerrar
            </Text>
          </Pressable>

          <View
            style={[
              styles.icon,
              {
                backgroundColor:
                  theme.backgroundSelected,
              },
            ]}
          >
            <SymbolView
              name={{
                ios: 'checkmark',
                android: 'check',
                web: 'check',
              }}
              size={48}
              tintColor={theme.primary}
            />
          </View>

          <Text
            style={[
              styles.title,
              { color: theme.text },
            ]}
          >
            ¡Tu avance fue registrado con éxito!
          </Text>

          <Text
            style={[
              styles.description,
              { color: theme.textSecondary },
            ]}
          >
            Revisa el progreso de tu equipo
          </Text>
        </View>
      </ProjectPanel>
    </AvancesLayout>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 24,
    padding: 8,
  },

  close: {
    alignSelf: 'flex-end',
    padding: 5,
  },

  icon: {
    width: 88,
    height: 88,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },

  title: {
    fontSize: 28,
    fontWeight: '700',
    lineHeight: 38,
  },

  description: {
    fontSize: 15,
    lineHeight: 23,
  },
});