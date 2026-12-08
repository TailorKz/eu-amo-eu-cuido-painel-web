import { useCallback, useEffect, useRef, useState } from 'react';

const EVENTOS_ATIVIDADE = [
  'mousemove',
  'mousedown',
  'keydown',
  'touchstart',
  'scroll',
] as const;

export interface UseInatividadeOpcoes {
  /** Tempo em minutos sem atividade até exibir o aviso. Default: 30 */
  tempoInatividadeMin?: number;
  /** Tempo em segundos do aviso (contagem regressiva) antes de desconectar. Default: 30 */
  tempoAvisoSeg?: number;
  /** Chamado quando a contagem regressiva chega a zero. */
  onInatividade?: () => void;
}

export interface UseInatividadeRetorno {
  /** Indica se o modal de aviso deve ser exibido. */
  mostrarAviso: boolean;
  /** Segundos restantes antes de desconectar. */
  tempoRestante: number;
  /** Reseta o timer e mantém o usuário conectado. */
  cancelarInatividade: () => void;
}

export function useInatividade({
  tempoInatividadeMin = 30,
  tempoAvisoSeg = 30,
  onInatividade,
}: UseInatividadeOpcoes = {}): UseInatividadeRetorno {
  const [mostrarAviso, setMostrarAviso] = useState(false);
  const [tempoRestante, setTempoRestante] = useState(tempoAvisoSeg);

  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const intervaloRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const onInatividadeRef = useRef(onInatividade);

  useEffect(() => {
    onInatividadeRef.current = onInatividade;
  }, [onInatividade]);

  const limparTimers = useCallback(() => {
    if (timeoutRef.current !== null) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    if (intervaloRef.current !== null) {
      clearInterval(intervaloRef.current);
      intervaloRef.current = null;
    }
  }, []);

  const iniciarAviso = useCallback(() => {
    if (intervaloRef.current !== null) {
      clearInterval(intervaloRef.current);
      intervaloRef.current = null;
    }

    if (tempoAvisoSeg <= 0) {
      setMostrarAviso(true);
      setTempoRestante(0);
      onInatividadeRef.current?.();
      return;
    }

    let restante = tempoAvisoSeg;
    setMostrarAviso(true);
    setTempoRestante(restante);

    intervaloRef.current = setInterval(() => {
      restante -= 1;
      setTempoRestante(restante);

      if (restante <= 0) {
        if (intervaloRef.current !== null) {
          clearInterval(intervaloRef.current);
          intervaloRef.current = null;
        }
        onInatividadeRef.current?.();
      }
    }, 1000);
  }, [tempoAvisoSeg]);

  /** Apenas agenda o timer de inatividade (sem alterar estado React). */
  const agendarInatividade = useCallback(() => {
    limparTimers();
    timeoutRef.current = setTimeout(
      iniciarAviso,
      tempoInatividadeMin * 60 * 1000,
    );
  }, [limparTimers, iniciarAviso, tempoInatividadeMin]);

  /** Reseta tudo: cancela aviso/contagem e reinicia o timer de inatividade. */
  const cancelarInatividade = useCallback(() => {
    agendarInatividade();
    setMostrarAviso(false);
    setTempoRestante(tempoAvisoSeg);
  }, [agendarInatividade, tempoAvisoSeg]);

  useEffect(() => {
    agendarInatividade();

    const handler = () => cancelarInatividade();

    EVENTOS_ATIVIDADE.forEach((evento) =>
      window.addEventListener(evento, handler, { capture: true, passive: true }),
    );

    return () => {
      EVENTOS_ATIVIDADE.forEach((evento) =>
        window.removeEventListener(evento, handler, { capture: true }),
      );
      limparTimers();
    };
  }, [agendarInatividade, cancelarInatividade, limparTimers]);

  return { mostrarAviso, tempoRestante, cancelarInatividade };
}
