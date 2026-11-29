import { useRef, useState } from 'react';

import { useAuth } from '../hooks/useAuth';

/**
 * Administra el formulario de inicio de sesión.
 */
export function useLoginViewModel() {
  const {
    iniciarSesion,
    cargando: cargandoSesion,
  } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [passwordVisible, setPasswordVisible] =
    useState(false);

  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  // Evita ejecutar dos solicitudes simultáneas.
  const enviandoRef = useRef(false);

  const cargando = cargandoSesion || enviando;

  // Actualizar el correo.
  function cambiarEmail(value: string): void {
    setEmail(value);
    setError('');
  }

  // Actualizar la contraseña.
  function cambiarPassword(value: string): void {
    setPassword(value);
    setError('');
  }

  // Mostrar u ocultar la contraseña.
  function alternarPassword(): void {
    setPasswordVisible(value => !value);
  }

  // Validar y enviar las credenciales a Roble.
  async function ingresar(): Promise<void> {
    if (cargandoSesion || enviandoRef.current) {
      return;
    }

    setError('');

    const correo = email.trim();

    if (!correo || !password) {
      setError('Completa el correo y la contraseña.');
      return;
    }

    const formatoCorreo = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!formatoCorreo.test(correo)) {
      setError('Ingresa un correo electrónico válido.');
      return;
    }

    enviandoRef.current = true;
    setEnviando(true);

    try {
      const resultado = await iniciarSesion({
        email: correo,
        password,
      });

      if (!resultado) {
        throw new Error('No fue posible iniciar sesión.');
      }

      // Eliminar la contraseña del formulario.
      setPassword('');
    } catch (caught) {
      console.error(
        '[LOGIN] Error al iniciar sesión:',
        caught
      );

      setError(
        caught instanceof Error && caught.message
          ? caught.message
          : 'No fue posible iniciar sesión. Inténtalo nuevamente.'
      );
    } finally {
      enviandoRef.current = false;
      setEnviando(false);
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