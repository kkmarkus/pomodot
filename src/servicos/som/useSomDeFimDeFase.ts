import { useCallback, useEffect } from 'react';
import { useAudioPlayer } from 'expo-audio';

// O som D ("ascendente lento"), gerado por scripts/gerar-sons.js; veja assets/sons/LEIA-ME.md.
const SOM = require('../../../assets/sons/fim-da-fase.wav');

// Um player já carregado: tocar é só `play()`. Ao terminar volta ao começo, para a próxima vez
// não pagar o custo do `seekTo` na hora de tocar. O `pause()` antes do `seekTo` é obrigatório: no
// Android, o player que terminou continua "para tocar", e voltar ao início sem pausar o faz
// recomeçar sozinho, em loop (e segurando o foco de áudio, abafando a música da pessoa).
export function useSomDeFimDeFase(): { tocar: () => void } {
  const player = useAudioPlayer(SOM);

  useEffect(() => {
    const inscricao = player.addListener('playbackStatusUpdate', (status) => {
      if (!status.didJustFinish) return;
      player.pause();
      void player.seekTo(0).catch((erro: unknown) => console.error(erro));
    });
    return () => inscricao.remove();
  }, [player]);

  const tocar = useCallback(() => {
    try {
      player.play();
    } catch (erro) {
      console.error(erro);
    }
  }, [player]);

  return { tocar };
}
