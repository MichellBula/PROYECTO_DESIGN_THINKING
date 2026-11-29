import { useState } from 'react';

import { useAuth } from '../hooks/useAuth';

export function useLoginViewModel() {
  const {
    iniciarSesion,
    cargando,
  } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [passwordVisible, setPasswordVisible] =
    useState(false);

  const [error, setError] = useState('');

  function cambiarEmail(value: string) {
    setEmail(value);
    setError('');
  }

  function cambiarPassword(value: string) {
    setPassword(value);
    setError('');
  }

  function alternarPassword() {
    setPasswordVisible(value => !value);
  }

  async function ingresar(): Promise<void> {
    if (cargando) return;

    setError('');

    const correo = email.trim();

    if (!correo || !password) {
      setError(
        'Completa el correo y la contraseña.'
      );
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
      setError(
        'Ingresa un correo electrónico válido.'
      );
      return;
    }

    try {
      await iniciarSesion({
        email: correo,
        password,
      });

      setPassword('');
      } catch (error) {
    console.error('Error al iniciar sesión:', error);

    setError(
      error instanceof Error
        ? error.message
        : 'No fue posible iniciar sesión.'
    );
  }
  }

  return {
    email,
    password,
    passwordVisible,
    error,
    cargando,

    cambiarEmail,
    cambiarPassword,
    alternarPassword,
    ingresar,
  };
}