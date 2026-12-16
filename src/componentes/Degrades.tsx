import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { cores } from '../tema/cores';
import { ALTURA_DO_DEGRADE, useReservaDaNavegacao } from './Navegacao';

// Cada tela de aba desenha o próprio degradê de baixo, no lugar da cápsula, e põe seus botões
// flutuantes DEPOIS dele: assim o "+" e o aviso ficam por cima do degradê e não são esmaecidos.
// A cápsula (que fica no layout das abas) continua por cima de tudo.
export function DegradeDaNavegacao() {
  const altura = useReservaDaNavegacao() + ALTURA_DO_DEGRADE;
  return (
    <View pointerEvents="none" style={[estilos.base, estilos.embaixo, { height: altura }]}>
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id="esmaecerEmbaixo" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={cores.fundo} stopOpacity={0} />
            <Stop offset="0.45" stopColor={cores.fundo} stopOpacity={0.8} />
            <Stop offset="1" stopColor={cores.fundo} stopOpacity={1} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#esmaecerEmbaixo)" />
      </Svg>
    </View>
  );
}

// Faixa curta no topo de uma lista que rola: o que sobe por baixo dos filtros (ou da barra de
// status) some aos poucos em vez de ser cortado de uma vez.
// `topo` desce a faixa (por exemplo, para começar abaixo da barra de status).
export function DegradeNoTopo({ altura, topo = 0 }: { altura: number; topo?: number }) {
  return (
    <View pointerEvents="none" style={[estilos.base, estilos.emCima, { top: topo, height: altura }]}>
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id="esmaecerEmCima" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={cores.fundo} stopOpacity={1} />
            <Stop offset="1" stopColor={cores.fundo} stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#esmaecerEmCima)" />
      </Svg>
    </View>
  );
}

const estilos = StyleSheet.create({
  base: { position: 'absolute', left: 0, right: 0 },
  embaixo: { bottom: 0 },
  emCima: { top: 0 },
});
