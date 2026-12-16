import { memo, useMemo } from 'react';
import Svg, { Circle, Path } from 'react-native-svg';

import { montarDial } from '../../backend/regras/dial';
import { cores } from '../tema/cores';
import { useDestaque } from '../contexto/AjustesContexto';

interface Props {
  tamanho: number;
  // Parte do tempo que resta: 1 = tempo cheio, 0 = acabou.
  fracao: number;
  // Duração total da fase em segundos: define quantos traços de minuto existem.
  duracaoSeg: number;
  // Esmaece o dial (pausado ou aguardando o próximo passo).
  apagado?: boolean;
}

// Um componente só para o Foco e o Standby ficarem idênticos. Toda a geometria vem de
// regras/dial.ts; aqui só se desenha. `memo`: o dial só redesenha quando o que vai nele muda.
export const DialDePontos = memo(function DialDePontos({ tamanho, fracao, duracaoSeg, apagado = false }: Props) {
  const destaque = useDestaque();
  const dial = useMemo(() => montarDial({ tamanho, fracao, duracaoSeg }), [tamanho, fracao, duracaoSeg]);
  const c = tamanho / 2;

  return (
    <Svg
      width={tamanho}
      height={tamanho}
      viewBox={`0 0 ${tamanho} ${tamanho}`}
      opacity={apagado ? 0.45 : 1}
      // O valor e o estado do tempo são lidos pela tela que usa o dial, não pelos pontos.
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Path d={dial.tracosApagados} stroke={cores.trilho} strokeWidth={2} strokeLinecap="round" fill="none" />
      <Path d={dial.tracosAcesos} stroke={cores.textoSecundario} strokeWidth={2} strokeLinecap="round" fill="none" />
      <Circle cx={c} cy={c} r={dial.raioDoAnel} stroke={cores.anel} strokeWidth={3} fill="none" />
      <Path d={dial.pontosApagados} fill={cores.pontoApagado} />
      <Path d={dial.pontosAcesos} fill={destaque} />
    </Svg>
  );
});
