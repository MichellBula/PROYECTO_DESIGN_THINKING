import {
    useCallback,
    useState,
} from 'react';

import {
    useFocusEffect,
} from '@react-navigation/native';

import { useDI } from '@/core/di/DIProvider';

import { TOKENS } from '@/core/di/tokens';

import { useAuth } from '@/features/auth/presentation/hooks/useAuth';

import type {
    ListadoSolicitudes,
} from '../../domain/entities/Solicitud';

type TabSolicitudes =
  | 'enviadas'
  | 'recibidas';

export function useSolicitudesViewModel() {

  const container = useDI();

  const repository = container.resolve(
    TOKENS.SolicitudRepository
  );

  const {
    idUsuario,
    estaAutenticado,
  } = useAuth();

  // ======================================================
  // ESTADOS
  // ======================================================

  const [tab, setTab] =
    useState<TabSolicitudes>('enviadas');

  const [listado, setListado] =
    useState<ListadoSolicitudes>({
      enviadas: [],
      recibidas: [],
    });

  const [cargando, setCargando] =
    useState(true);

  const [error, setError] =
    useState('');

  // Permite volver a consultar los datos manualmente.

  const [version, setVersion] =
    useState(0);

  // ======================================================
  // CONSULTAR SOLICITUDES REALES
  // ======================================================

  useFocusEffect(
    useCallback(() => {

      let activo = true;

      async function cargarSolicitudes() {

        setCargando(true);
        setError('');

        setListado({
          enviadas: [],
          recibidas: [],
        });

        try {

          if (
            !estaAutenticado ||
            idUsuario === null
          ) {
            throw new Error(
              'No se encontró un perfil de usuario activo.'
            );
          }

          const resultado =
            await repository.obtenerSolicitudes(
              idUsuario
            );

          if (!activo) return;

          setListado(resultado);

        } catch (error) {

          if (!activo) return;

          console.error(
            'Error consultando solicitudes:',
            error
          );

          setError(
            error instanceof Error
              ? error.message
              : 'No fue posible cargar las solicitudes.'
          );

        } finally {

          if (activo) {
            setCargando(false);
          }

        }
      }

      void cargarSolicitudes();

      return () => {
        activo = false;
      };

    }, [
      repository,
      idUsuario,
      estaAutenticado,
      version,
    ])
  );

  // ======================================================
  // ACTUALIZAR SOLICITUDES
  // ======================================================

  function refrescar(): void {

    if (cargando) return;

    setVersion(actual => actual + 1);
  }

  // ======================================================
  // SOLICITUDES DE LA PESTAÑA SELECCIONADA
  // ======================================================

  const solicitudes =
    tab === 'enviadas'
      ? listado.enviadas
      : listado.recibidas;

  // ======================================================
  // INFORMACIÓN PARA LA PANTALLA
  // ======================================================

  return {
    tab,
    setTab,

    solicitudes,

    enviadas: listado.enviadas,
    recibidas: listado.recibidas,

    cantidadEnviadas:
      listado.enviadas.length,

    cantidadRecibidas:
      listado.recibidas.length,

    cargando,
    error,

    refrescar,
  };
}