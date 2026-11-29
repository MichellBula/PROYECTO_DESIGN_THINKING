import {
  useCallback,
  useRef,
  useState,
} from 'react';

import { useFocusEffect } from '@react-navigation/native';

import { useDI } from '@/core/di/DIProvider';
import { TOKENS } from '@/core/di/tokens';

import type { MiProyecto } from '@/features/projects/domain/entities/MiProyecto';

import type {
  EtapaConProgreso,
} from '@/features/etapa/domain/entities/Etapa';

import {
  calcularProgresoEtapa,
  calcularProgresoProyecto,
} from '@/features/etapa/domain/services/ProgresoService';

export function useAvancesProyectoViewModel(
  idProyecto: number
) {
  const container = useDI();

  const etapaRepository = container.resolve(
    TOKENS.EtapaRepository
  );

  const avanceRepository = container.resolve(
    TOKENS.AvanceRepository
  );

  const proyectoRepository = container.resolve(
    TOKENS.MisProyectosRepository
  );

  const [proyecto, setProyecto] =
    useState<MiProyecto | null>(null);

  const [etapas, setEtapas] =
    useState<EtapaConProgreso[]>([]);

  const [puedeCrear, setPuedeCrear] =
    useState(false);

  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);

  const [error, setError] = useState('');
  const [errorCrear, setErrorCrear] = useState('');

  const [version, setVersion] = useState(0);

  const creandoRef = useRef(false);

  useFocusEffect(
    useCallback(() => {
      let activo = true;

      async function cargar() {
        setCargando(true);
        setError('');
        setPuedeCrear(false);
        setProyecto(null);
        setEtapas([]);

        try {
          const proyectoReal =
            await proyectoRepository.obtenerProyecto(
              idProyecto
            );

          const [etapasRaw, permiso] =
            await Promise.all([
              etapaRepository.obtenerEtapasPorProyecto(
                idProyecto
              ),

              etapaRepository.puedeCrearEtapa(
                idProyecto
              ),
            ]);

          const etapasConProgreso = await Promise.all(
            etapasRaw.map(async etapa => {
              const avances =
                await avanceRepository.getAvancesByEtapa(
                  etapa.idEtapa
                );

              return {
                ...etapa,
                cantidadAvances: avances.length,
                progreso: calcularProgresoEtapa(
                  avances.length
                ),
              };
            })
          );

          if (!activo) return;

          setProyecto(proyectoReal);
          setEtapas(etapasConProgreso);
          setPuedeCrear(permiso);

        } catch (error) {
          if (!activo) return;

          setError(
            error instanceof Error
              ? error.message
              : 'No fue posible cargar las etapas.'
          );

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
      etapaRepository,
      avanceRepository,
      proyectoRepository,
      version,
    ])
  );

  function refrescar() {
    setVersion(valor => valor + 1);
  }

  async function crearEtapa(
    nombreEtapa: string
  ): Promise<boolean> {

    if (
      creandoRef.current ||
      !puedeCrear ||
      cargando
    ) {
      return false;
    }

    setErrorCrear('');

    if (!nombreEtapa.trim()) {
      setErrorCrear(
        'Ingresa el nombre de la etapa.'
      );

      return false;
    }

    creandoRef.current = true;
    setGuardando(true);

    try {
      await etapaRepository.crearEtapa({
        idProyecto,
        nombreEtapa: nombreEtapa.trim(),
      });

      refrescar();

      return true;

    } catch (error) {
      setErrorCrear(
        error instanceof Error
          ? error.message
          : 'No fue posible crear la etapa.'
      );

      return false;

    } finally {
      creandoRef.current = false;
      setGuardando(false);
    }
  }

  return {
    proyecto,
    etapas,
    puedeCrear,
    cargando,
    guardando,
    error,
    errorCrear,
    progresoGeneral: calcularProgresoProyecto(etapas),
    crearEtapa,
    refrescar,
    limpiarErrorCrear: () => setErrorCrear(''),
  };
}