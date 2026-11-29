import { useRef, useState } from 'react';

import { useDI } from '@/core/di/DIProvider';
import { TOKENS } from '@/core/di/tokens';

export function useRegistroViewModel() {
  const container = useDI();

  const repository = container.resolve(
    TOKENS.AuthRepository
  );

  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [carrera, setCarrera] = useState('');
  const [semestre, setSemestre] = useState('');
  const [password, setPassword] = useState('');
  const [confirmarPassword, setConfirmarPassword] =
    useState('');

  const [passwordVisible, setPasswordVisible] =
    useState(false);

  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [registroExitoso, setRegistroExitoso] =
    useState(false);

  const procesando = useRef(false);

  async function registrar(
    completar = false
  ): Promise<void> {
    if (procesando.current || registroExitoso) {
      return;
    }

    setError('');
    setMensaje('');

    const nombreCompleto = nombre.trim();
    const correo = email.trim().toLowerCase();
    const carreraUsuario = carrera.trim();
    const semestreTexto = semestre.trim();
    const numeroSemestre = Number(semestreTexto);

    if (
      !nombreCompleto ||
      !correo ||
      !carreraUsuario ||
      !semestreTexto ||
      !password ||
      !confirmarPassword
    ) {
      setError('Completa todos los campos.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
      setError('Ingresa un correo electrónico válido.');
      return;
    }

    if (
      !/^\d+$/.test(semestreTexto) ||
      !Number.isSafeInteger(numeroSemestre) ||
      numeroSemestre <= 0
    ) {
      setError('Ingresa un semestre válido.');
      return;
    }

    if (!completar && password.length < 8) {
      setError(
        'La contraseña debe tener al menos 8 caracteres.'
      );
      return;
    }

    if (password !== confirmarPassword) {
      setError('Las contraseñas no coinciden.');
      return;
    }

    procesando.current = true;
    setCargando(true);

    try {
      const datos = {
        name: nombreCompleto,
        email: correo,
        carrera: carreraUsuario,
        semestre: numeroSemestre,
        password,
      };

      if (completar) {
        await repository.completarRegistro(datos);
      } else {
        await repository.registrarConPerfil(datos);
      }

      setPassword('');
      setConfirmarPassword('');
      setRegistroExitoso(true);

      setMensaje(
        'Tu cuenta está lista. Ya puedes iniciar sesión.'
      );

    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : 'No fue posible completar el registro.'
      );

    } finally {
      procesando.current = false;
      setCargando(false);
    }
  }

  return {
    nombre,
    setNombre,

    email,
    setEmail,

    carrera,
    setCarrera,

    semestre,
    setSemestre,

    password,
    setPassword,

    confirmarPassword,
    setConfirmarPassword,

    passwordVisible,
    setPasswordVisible,

    cargando,
    error,
    mensaje,
    registroExitoso,

    registrar,
  };
}