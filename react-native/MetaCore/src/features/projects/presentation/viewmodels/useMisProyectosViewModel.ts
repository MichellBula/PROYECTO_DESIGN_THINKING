import {
    useCallback,
    useMemo,
    useState,
} from 'react';

import { useFocusEffect } from '@react-navigation/native';

import { RobleClient } from '@/core/roble/RobleClient';

import { useAuth } from '@/features/auth/presentation/hooks/useAuth';

import type {
    MiProyecto,
} from '../../domain/entities/MiProyecto';

import {
    MisProyectosRemoteDataSource,
} from '../../data/datasources/MisProyectosRemoteDataSource';

import {
    MisProyectosRepositoryImpl,
} from '../../data/repositories/MisProyectosRepositoryImpl';

const repository = new MisProyectosRepositoryImpl(
  new MisProyectosRemoteDataSource(
    RobleClient.instance
  )
);

export function useMisProyectosViewModel() {
  const { usuarioAutenticado } = useAuth();

  const idAutenticador =
    usuarioAutenticado?.userId;

  const [proyectos, setProyectos] =
    useState<MiProyecto[]>([]);

  const [query, setQuery] = useState('');

  const [cargando, setCargando] = useState(true);

  const [error, setError] = useState('');

  const [version, setVersion] = useState(0);

  useFocusEffect(
    useCallback(() => {
      let activo = true;

      async function cargar() {
        setCargando(true);
        setError('');
        setProyectos([]);

        try {
          if (!idAutenticador) {
            throw new Error('Debes iniciar sesión.');
          }

          const resultado =
            await repository.obtenerMisProyectos();

          if (activo) {
            setProyectos(resultado);
          }

        } catch (error) {
          if (activo) {
            setError(
              error instanceof Error
                ? error.message
                : 'No fue posible cargar los proyectos.'
            );
          }

        } finally {
          if (activo) {
            setCargando(false);
          }
        }
      }

      void cargar();

      return () => {
        activo = false;
      };
    }, [idAutenticador, version])
  );

  const proyectosVisibles = useMemo(() => {
    const texto = query.trim().toLowerCase();

    return proyectos.filter(proyecto =>
      `${proyecto.nombre} ${proyecto.categoria}`
        .toLowerCase()
        .includes(texto)
    );
  }, [proyectos, query]);

  function refrescar() {
    setVersion(valor => valor + 1);
  }

  return {
    proyectos: proyectosVisibles,
    query,
    setQuery,
    cargando,
    error,
    refrescar,
  };
}

export function useMiProyectoDetalleViewModel(
  idProyecto: number
) {
  const { usuarioAutenticado } = useAuth();

  const idAutenticador =
    usuarioAutenticado?.userId;

  const [proyecto, setProyecto] =
    useState<MiProyecto | null>(null);

  const [cargando, setCargando] = useState(true);

  const [error, setError] = useState('');

  const [version, setVersion] = useState(0);

  useFocusEffect(
    useCallback(() => {
      let activo = true;

      async function cargar() {
        setCargando(true);
        setError('');
        setProyecto(null);

        try {
          if (!idAutenticador) {
            throw new Error('Debes iniciar sesión.');
          }

          const resultado =
            await repository.obtenerProyecto(
              idProyecto
            );

          if (activo) {
            setProyecto(resultado);
          }

        } catch (error) {
          if (activo) {
            setError(
              error instanceof Error
                ? error.message
                : 'No fue posible cargar el proyecto.'
            );
          }

        } finally {
          if (activo) {
            setCargando(false);
          }
        }
      }

      void cargar();

      return () => {
        activo = false;
      };

    }, [
      idProyecto,
      idAutenticador,
      version,
    ])
  );

  function refrescar() {
    setVersion(valor => valor + 1);
  }

  return {
    proyecto,
    cargando,
    error,
    refrescar,
  };
}