import {
    useCallback,
    useRef,
    useState,
} from 'react';

import { useFocusEffect } from '@react-navigation/native';

import { useDI } from '@/core/di/DIProvider';
import { TOKENS } from '@/core/di/tokens';

import type { Etapa } from '@/features/etapa/domain/entities/Etapa';

import {
    calcularProgresoEtapa,
    puedeRegistrarAvance,
} from '@/features/etapa/domain/services/ProgresoService';

import {
    Avance,
    type RegistroAvance,
} from '../../domain/entities/Avance';

export function useEtapaDetalleViewModel(
  idProyecto: number,
  idEtapa: number
) {
  const container = useDI();

  const etapaRepository = container.resolve(
    TOKENS.EtapaRepository
  );

  const avanceRepository = container.resolve(
    TOKENS.AvanceRepository
  );

  const [etapa, setEtapa] =
    useState<Etapa | null>(null);

  const [avances, setAvances] =
    useState<RegistroAvance[]>([]);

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
        setEtapa(null);
        setAvances([]);

        try {
          const etapaReal =
            await etapaRepository.obtenerEtapaPorId(
              idEtapa
            );

          if (!etapaReal) {
            throw new Error(
              'No se encontró la etapa.'
            );
          }

          if (etapaReal.idProyecto !== idProyecto) {
            throw new Error(
              'La etapa no pertenece a este proyecto.'
            );
          }

          const registros =
            await avanceRepository.getAvancesByEtapa(
              idEtapa
            );

          if (!activo) return;

          setEtapa(etapaReal);
          setAvances(registros);

        } catch (error) {
          if (!activo) return;

          setError(
            error instanceof Error
              ? error.message
              : 'No fue posible cargar la etapa.'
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
      idEtapa,
      etapaRepository,
      avanceRepository,
      version,
    ])
  );

  function refrescar() {
    setVersion(valor => valor + 1);
  }

  async function crearAvance(
    comentario: string
  ): Promise<boolean> {

    if (
      creandoRef.current ||
      cargando ||
      !etapa ||
      etapa.idEtapa !== idEtapa ||
      etapa.idProyecto !== idProyecto
    ) {
      return false;
    }

    setErrorCrear('');

    if (!comentario.trim()) {
      setErrorCrear(
        'Describe el avance realizado.'
      );

      return false;
    }

    if (!puedeRegistrarAvance(avances.length)) {
      setErrorCrear(
        'La etapa ya alcanzó el 100%.'
      );

      return false;
    }

    creandoRef.current = true;
    setGuardando(true);

    try {
      const avance = new Avance(
        idEtapa,
        comentario.trim(),
        new Date()
      );

      await avanceRepository.createAvance(avance);

      refrescar();

      return true;

    } catch (error) {
      setErrorCrear(
        error instanceof Error
          ? error.message
          : 'No fue posible registrar el avance.'
      );

      return false;

    } finally {
      creandoRef.current = false;
      setGuardando(false);
    }
  }

  return {
    etapa,
    avances,
    cargando,
    guardando,
    error,
    errorCrear,

    progreso: calcularProgresoEtapa(
      avances.length
    ),

    puedeAgregar:
      !!etapa &&
      !cargando &&
      !error &&
      puedeRegistrarAvance(avances.length),

    crearAvance,
    refrescar,
    limpiarErrorCrear: () => setErrorCrear(''),
  };
}
