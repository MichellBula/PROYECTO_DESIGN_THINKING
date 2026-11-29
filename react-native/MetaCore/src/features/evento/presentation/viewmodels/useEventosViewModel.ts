import {
    useCallback,
    useRef,
    useState,
} from 'react';

import { useFocusEffect } from '@react-navigation/native';

import { useDI } from '@/core/di/DIProvider';
import { TOKENS } from '@/core/di/tokens';

import { useAuth } from '@/features/auth/presentation/hooks/useAuth';

import type {
    CrearEventoInput,
    Evento,
} from '../../domain/entities/Evento';

import {
    desplazarCalendario,
    obtenerDiasMes,
    obtenerDiasSemana,
    obtenerEventosDelDia,
    obtenerTituloCalendario,
    type VistaCalendario,
} from '../../domain/services/CalendarioService';

export function useEventosViewModel(idProyecto: number) {
  const container = useDI();

  const repository = container.resolve(
    TOKENS.EventoRepository
  );

  const perfilRepository = container.resolve(
    TOKENS.PerfilRepository
  );

  const { usuarioAutenticado } = useAuth();

  const idAutenticador = usuarioAutenticado?.userId;

  const [eventos, setEventos] = useState<Evento[]>([]);
  const [puedeCrear, setPuedeCrear] = useState(false);

  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);

  const [error, setError] = useState('');
  const [errorCrear, setErrorCrear] = useState('');
  const [mensaje, setMensaje] = useState('');

  const [vista, setVista] =
    useState<VistaCalendario>('mensual');

  const [fechaActual, setFechaActual] =
    useState(new Date());

  const [diaSeleccionado, setDiaSeleccionado] =
    useState<Date | null>(null);

  const [formularioVisible, setFormularioVisible] =
    useState(false);

  const [version, setVersion] = useState(0);

  const guardandoRef = useRef(false);

  // Consultar eventos cuando se abre la pantalla.

  useFocusEffect(
    useCallback(() => {
      let activo = true;

      async function cargarEventos() {
        setCargando(true);
        setError('');
        setPuedeCrear(false);
        setEventos([]);

        try {
          if (!idAutenticador) {
            throw new Error('Debes iniciar sesión.');
          }

          if (
            !Number.isSafeInteger(idProyecto) ||
            idProyecto <= 0
          ) {
            throw new Error(
              'El identificador del proyecto no es válido.'
            );
          }

          // Verificar que el proyecto pertenezca al usuario.

          const perfil =
            await perfilRepository.obtenerPorAutenticador(
              idAutenticador
            );

          const pertenece = perfil?.proyectos.some(
            proyecto =>
              proyecto.idProyecto === idProyecto
          );

          if (!pertenece) {
            throw new Error(
              'No perteneces a este proyecto.'
            );
          }

          const resultado =
            await repository.obtenerEventosPorProyecto(
              idProyecto
            );

          if (!activo) return;

          setEventos(resultado.eventos);
          setPuedeCrear(resultado.puedeCrear);

        } catch (error) {
          if (!activo) return;

          setError(
            error instanceof Error
              ? error.message
              : 'No fue posible cargar los eventos.'
          );

        } finally {
          if (activo) {
            setCargando(false);
          }
        }
      }

      void cargarEventos();

      return () => {
        activo = false;
      };

    }, [
      repository,
      perfilRepository,
      idProyecto,
      idAutenticador,
      version,
    ])
  );

  // Cambiar entre vista semanal y mensual.

  function cambiarVista(nuevaVista: VistaCalendario) {
    setVista(nuevaVista);
    setDiaSeleccionado(null);
  }

  function anterior() {
    setFechaActual(fecha =>
      desplazarCalendario(fecha, vista, -1)
    );

    setDiaSeleccionado(null);
  }

  function siguiente() {
    setFechaActual(fecha =>
      desplazarCalendario(fecha, vista, 1)
    );

    setDiaSeleccionado(null);
  }

  function irHoy() {
    setFechaActual(new Date());
    setDiaSeleccionado(null);
  }

  function refrescar() {
    if (guardandoRef.current) return;

    setVersion(valor => valor + 1);
  }

  // Abrir formulario.

  function abrirFormulario() {
    if (
      !puedeCrear ||
      cargando ||
      guardandoRef.current
    ) {
      return;
    }

    setErrorCrear('');
    setMensaje('');
    setFormularioVisible(true);
  }

  function cerrarFormulario() {
    if (guardandoRef.current) return;

    setFormularioVisible(false);
    setErrorCrear('');
  }

  // Guardar evento en Roble.

  async function crearEvento(
    datos: Omit<CrearEventoInput, 'idProyecto'>
  ): Promise<void> {
    if (
      guardandoRef.current ||
      !puedeCrear ||
      cargando ||
      !idAutenticador
    ) {
      return;
    }

    guardandoRef.current = true;

    setGuardando(true);
    setErrorCrear('');
    setMensaje('');

    try {
      const evento = await repository.crearEvento({
        ...datos,
        idProyecto,
      });

      setFechaActual(evento.fechaInicio);
      setDiaSeleccionado(null);

      setFormularioVisible(false);
      setMensaje('Evento creado correctamente.');

      setVersion(valor => valor + 1);

    } catch (error) {
      setErrorCrear(
        error instanceof Error
          ? error.message
          : 'No fue posible crear el evento.'
      );

    } finally {
      guardandoRef.current = false;
      setGuardando(false);
    }
  }

  const dias =
    vista === 'mensual'
      ? obtenerDiasMes(fechaActual)
      : obtenerDiasSemana(fechaActual);

  const tituloCalendario =
    obtenerTituloCalendario(fechaActual, vista);

  const eventosSeleccionados = diaSeleccionado
    ? obtenerEventosDelDia(eventos, diaSeleccionado)
    : [];

  return {
    eventos,
    puedeCrear,

    cargando,
    guardando,
    error,
    errorCrear,
    mensaje,

    vista,
    fechaActual,
    dias,
    tituloCalendario,

    diaSeleccionado,
    setDiaSeleccionado,
    eventosSeleccionados,

    formularioVisible,

    cambiarVista,
    anterior,
    siguiente,
    irHoy,
    refrescar,

    abrirFormulario,
    cerrarFormulario,
    crearEvento,
  };
}