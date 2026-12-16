import { useEffect, useRef, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import {
  ANEIS, desvioNoGiro, destinoDoImpulso, DURACAO_DO_IMPULSO_MS, posicaoNoImpulso, quadroDoToque, valorCircular, type Anel,
} from '../regras/relogio';
import { cores } from '../tema/cores';
import { AneisDoRelogio } from './AneisDoRelogio';
import { FolhaInferior } from './FolhaInferior';
import { NumeroPixel } from './NumeroPixel';

const pad = (n: number) => String(n).padStart(2, '0');

interface Props {
  inicial: string; // HH:MM
  aoCancelar: () => void;
  aoConfirmar: (hora: string) => void;
}

export function FolhaDeRelogio({ inicial, aoCancelar, aoConfirmar }: Props) {
  const { width, height } = useWindowDimensions();
  const [hora, setHora] = useState<Record<Anel, number>>(() => {
    const [h, m] = inicial.split(':').map(Number);
    return { hora: h, minuto: m };
  });
  const [arrasto, setArrasto] = useState<{ anel: Anel; delta: number } | null>(null);

  const posicao = arrasto ? { ...hora, [arrasto.anel]: hora[arrasto.anel] + arrasto.delta } : hora;
  const h = valorCircular(posicao.hora, ANEIS.hora.total);
  const m = valorCircular(posicao.minuto, ANEIS.minuto.total);

  // Só durante a animação de um toque; null = a bolinha segue o giro do anel.
  const [desvio, setDesvio] = useState<Record<Anel, number | null>>({ hora: null, minuto: null });
  const soltarBolinha = (anel: Anel, valor: number | null) => setDesvio((d) => ({ ...d, [anel]: valor }));
  // Para onde o anel está indo depois de um toque: é o que o ✓ grava.
  const destino = useRef<Partial<Record<Anel, number>>>({});

  // O gesto guarda as funções do primeiro desenho; a posição atual é lida daqui.
  const atual = useRef(hora);
  const mover = (anel: Anel, valor: number) => {
    atual.current = { ...atual.current, [anel]: valor };
    setHora(atual.current);
  };
  const andar = (anel: Anel, delta: number) => mover(anel, valorCircular(atual.current[anel] + delta, ANEIS[anel].total));

  // O quadro de animação de cada anel que ainda gira.
  const quadros = useRef<Partial<Record<Anel, number>>>({});
  useEffect(() => {
    const emAndamento = quadros.current;
    return () => Object.values(emAndamento).forEach(cancelAnimationFrame);
  }, []);

  const parar = (anel: Anel) => {
    delete destino.current[anel];
    soltarBolinha(anel, null);
    const quadro = quadros.current[anel];
    if (quadro === undefined) return false;
    cancelAnimationFrame(quadro);
    delete quadros.current[anel];
    return true;
  };

  const girar = (anel: Anel, de: number, para: number) => {
    let inicio: number | null = null;
    const quadro = (agora: number) => {
      inicio ??= agora;
      const t = (agora - inicio) / DURACAO_DO_IMPULSO_MS;
      mover(anel, t >= 1 ? valorCircular(para, ANEIS[anel].total) : posicaoNoImpulso(de, para, t));
      if (t < 1) quadros.current[anel] = requestAnimationFrame(quadro);
      else delete quadros.current[anel];
    };
    quadros.current[anel] = requestAnimationFrame(quadro);
  };

  const tocar = (anel: Anel, delta: number) => {
    const de = atual.current[anel];
    const para = Math.round(de + delta);
    destino.current[anel] = valorCircular(para, ANEIS[anel].total);
    let inicio: number | null = null;
    const quadro = (agora: number) => {
      inicio ??= agora;
      const q = quadroDoToque(de, para - de, agora - inicio);
      mover(anel, q.fim ? valorCircular(para, ANEIS[anel].total) : q.posicao);
      soltarBolinha(anel, q.fim ? null : q.desvio);
      if (!q.fim) quadros.current[anel] = requestAnimationFrame(quadro);
      else {
        delete quadros.current[anel];
        delete destino.current[anel];
      }
    };
    quadros.current[anel] = requestAnimationFrame(quadro);
  };

  const soltar = (anel: Anel, delta: number, velocidade: number) => {
    setArrasto(null);
    const de = atual.current[anel] + delta;
    const para = destinoDoImpulso(de, velocidade, ANEIS[anel].total);
    if (para === Math.round(de)) return mover(anel, valorCircular(para, ANEIS[anel].total));
    mover(anel, de);
    girar(anel, de, para);
  };

  // Para o leitor de tela, que não arrasta anel: cada metade do mostrador sobe e desce.
  const digitos = (anel: Anel, valor: number, nome: string) => (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={nome}
      accessibilityValue={{ text: String(valor) }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => andar(anel, e.nativeEvent.actionName === 'increment' ? 1 : -1)}
    >
      <NumeroPixel valor={pad(valor)} tamanho={48} cor={cores.creme} caixaDoDesenho />
    </View>
  );

  return (
    <FolhaInferior rotulo="AVISAR ÀS" aoCancelar={aoCancelar}>
      <View style={estilos.linha}>
        {digitos('hora', h, 'Hora')}
        <NumeroPixel valor=":" tamanho={48} cor={cores.creme} />
        {digitos('minuto', m, 'Minuto')}
      </View>
      <View style={estilos.aneis}>
        <AneisDoRelogio
          // Encosta na borda da tela; em telas baixas, a altura é que limita.
          lado={Math.round(Math.min(width, height * 0.48, 440))}
          posicao={posicao}
          desvio={{
            hora: desvio.hora ?? desvioNoGiro(posicao.hora),
            minuto: desvio.minuto ?? desvioNoGiro(posicao.minuto),
          }}
          aoTocar={tocar}
          aoPegar={parar}
          aoArrastar={(anel, delta) => setArrasto({ anel, delta })}
          aoSoltar={soltar}
          aoConfirmar={() =>
            aoConfirmar(`${pad(destino.current.hora ?? h)}:${pad(destino.current.minuto ?? m)}`)
          }
        />
      </View>
    </FolhaInferior>
  );
}

const estilos = StyleSheet.create({
  // `caixaDoDesenho` nos dígitos: sem ele a linha cresce assim que sai do "00:00" (só desenhado na
  // grade) e a folha, ancorada embaixo, dá um salto para cima.
  // Pela linha de base: horas e minutos são NumeroPixel separados, e os 0 e os ":" desenhados na grade
  // (View) ficariam acima dos números da fonte (Text) se a linha só alinhasse pelo topo.
  linha: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'center', gap: 4 },
  aneis: { alignSelf: 'flex-end', marginRight: -16 }, // desfaz a margem da folha
});
