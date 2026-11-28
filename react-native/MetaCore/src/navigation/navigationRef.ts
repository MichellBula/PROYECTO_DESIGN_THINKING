import {
    createNavigationContainerRef,
    StackActions,
} from '@react-navigation/native';

import type {
    MainTabParamList,
    RootStackParamList,
} from './types';

export const navigationRef =
  createNavigationContainerRef<RootStackParamList>();

export function navigateToTab(
  screen: keyof MainTabParamList
): void {
  if (!navigationRef.isReady()) return;

  const state = navigationRef.getRootState();

  if (!state) return;

  const currentScreen =
    state.routes[state.index]?.name;

  if (currentScreen === 'MainTabs') {
    navigationRef.navigate('MainTabs', {
      screen,
    });
  } else {
    navigationRef.dispatch(
      StackActions.popTo('MainTabs', {
        screen,
      })
    );
  }
}

export function canGoBack(): boolean {
  return (
    navigationRef.isReady() &&
    navigationRef.canGoBack()
  );
}

export function goBack(): void {
  if (canGoBack()) {
    navigationRef.goBack();
  }
}