import { useState } from 'react';

import { useAuth } from '@/features/auth/presentation/hooks/useAuth';

export function usePerfilViewModel() {
  const {
    usuarioAutenticado,
    perfilUsuario,
    cargando,
    estaAutenticado,
    necesitaCompletarPerfil,
    actualizarPerfil,
    cerrarSesion,
  } = useAuth();

  const [error, setError] = useState('');

  async function refrescar(): Promise<void> {
    if (cargando) return;

    setError('');

    try {
      await actualizarPerfil();
    } catch {
      setError(
        'No fue posible actualizar el perfil.'
      );
    }
  }

  async function salir(): Promise<void> {
    if (cargando) return;

    setError('');

    try {
      await cerrarSesion();
    } catch {
      setError(
        'No fue posible cerrar la sesión correctamente.'
      );
    }
  }

  return {
    usuarioAutenticado,
    perfil: perfilUsuario,
    cargando,
    estaAutenticado,
    necesitaCompletarPerfil,
    error,
    refrescar,
    salir,
  };
}