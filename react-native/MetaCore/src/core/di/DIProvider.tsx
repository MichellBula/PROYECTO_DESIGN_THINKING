import {
    createContext,
    useContext,
    type PropsWithChildren,
} from 'react';

import type { Container } from './container';

const DIContext = createContext<Container | null>(null);

type Props = PropsWithChildren<{
  container: Container;
}>;

export function DIProvider({ children, container }: Props) {
  return (
    <DIContext.Provider value={container}>
      {children}
    </DIContext.Provider>
  );
}

export function useDI() {
  const container = useContext(DIContext);

  if (!container) {
    throw new Error('DIProvider no está configurado.');
  }

  return container;
}