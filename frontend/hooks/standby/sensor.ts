import { useEffect, useRef } from 'react';
import { Accelerometer } from 'expo-sensors';

import { detectorEm, lerPosicao, observar, type Posicao } from '../../../backend/regras/standby';

const INTERVALO_MS = 200; // mais rápido pediria permissão no Android 12+

// Avisa quando o celular se firma em outra posição. Só escuta o sensor enquanto `ligado`;
// `inicial` é o que se supõe ao começar (null = não supor nada).
export function usePosicaoDoCelular(ligado: boolean, inicial: Posicao | null, aoMudar: (nova: Posicao, anterior: Posicao | null) => void) {
  const chamada = useRef(aoMudar);
  const suposta = useRef(inicial);
  useEffect(() => {
    chamada.current = aoMudar;
    suposta.current = inicial;
  });

  useEffect(() => {
    if (!ligado) return;
    let detector = detectorEm(suposta.current);
    let inscricao: { remove: () => void } | null = null;
    let vivo = true;
    Accelerometer.isAvailableAsync().then(
      (tem) => {
        if (!tem || !vivo) return;
        Accelerometer.setUpdateInterval(INTERVALO_MS);
        inscricao = Accelerometer.addListener((leitura) => {
          const antes = detector.posicao;
          detector = observar(detector, lerPosicao(leitura), Date.now());
          if (detector.posicao !== antes) chamada.current(detector.posicao!, antes);
        });
      },
      (erro) => console.error(erro),
    );
    return () => {
      vivo = false;
      inscricao?.remove();
    };
  }, [ligado]);
}
