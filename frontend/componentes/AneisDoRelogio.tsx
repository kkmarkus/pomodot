import { useEffect, useState } from 'react';
import { Animated, PanResponder, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import {
  ANEIS, ANGULO_DO_MARCADOR, CASA_DO_NUMERO, anelDoToque, anguloDoPonto, deslocamento, numerosVisiveis, pontoNoAnel, RAIOS, valorCircular,
  velocidadeDoAnel,
  type Anel,
} from '../../backend/regras/relogio';
import { cores } from '../tema/cores';
import { fontes } from '../tema/tipografia';
import { IconePixel } from './IconePixel';
import { useDestaque } from '../contexto/AjustesContexto';

// A bolinha do número escolhido: dá um pulo a cada valor que passa por ela.
function Bolinha({ x, y, valor }: { x: number; y: number; valor: number }) {
  const destaque = useDestaque();
  const [escala] = useState(() => new Animated.Value(1));
  useEffect(() => {
    escala.setValue(1.22);
    Animated.spring(escala, { toValue: 1, friction: 4, tension: 160, useNativeDriver: true }).start();
  }, [valor, escala]);
  return (
    <Animated.View
      style={[
        estilos.casa,
        { backgroundColor: destaque },
        { left: x - CASA_DO_NUMERO / 2, top: y - CASA_DO_NUMERO / 2, transform: [{ scale: escala }] },
      ]}
    />
  );
}

interface Props {
  lado: number; // largura e altura do quadrado
  posicao: Record<Anel, number>;
  desvio: Record<Anel, number>; // quanto a bolinha está fora do marcador, em valores
  aoTocar: (anel: Anel, delta: number) => void;
  aoPegar: (anel: Anel) => boolean; // para o impulso; true se o anel ainda girava
  aoArrastar: (anel: Anel, delta: number) => void;
  aoSoltar: (anel: Anel, delta: number, velocidade: number) => void;
  aoConfirmar: () => void;
}


// Os anéis do relógio: arrastar gira, tocar num número o leva ao marcador.
export function AneisDoRelogio({ lado, posicao, desvio, aoTocar, aoPegar, aoArrastar, aoSoltar, aoConfirmar }: Props) {
  const destaque = useDestaque();
  // Os desenhos não recebem toque, então locationX/Y são sempre relativos ao quadrado.
  const [gesto] = useState(() => {
    let toque: { anel: Anel; x: number; y: number; angulo: number; girava: boolean } | null = null;
    const delta = (dx: number, dy: number) =>
      deslocamento(toque!.angulo, anguloDoPonto(toque!.x + dx, toque!.y + dy, lado), ANEIS[toque!.anel].passo);
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => {
        const { locationX: x, locationY: y } = e.nativeEvent;
        const anel = anelDoToque(x, y, lado);
        toque = anel && { anel, x, y, angulo: anguloDoPonto(x, y, lado), girava: aoPegar(anel) };
      },
      onPanResponderMove: (_, g) => {
        if (toque) aoArrastar(toque.anel, delta(g.dx, g.dy));
      },
      onPanResponderRelease: (_, g) => {
        if (!toque) return;
        const { anel, x, y, angulo, girava } = toque;
        const { passo } = ANEIS[anel];
        if (Math.hypot(g.dx, g.dy) < 8) {
          // Tocar num anel girando só o segura; parado, leva o número tocado ao marcador.
          if (girava) aoSoltar(anel, 0, 0);
          else aoTocar(anel, (angulo - ANGULO_DO_MARCADOR) / passo);
        } else {
          aoSoltar(anel, delta(g.dx, g.dy), velocidadeDoAnel(x + g.dx, y + g.dy, g.vx, g.vy, lado, passo));
        }
        toque = null;
      },
      onPanResponderTerminate: () => {
        if (toque) aoSoltar(toque.anel, 0, 0);
        toque = null;
      },
    });
  });

  const numeros = (anel: Anel, raio: number) =>
    numerosVisiveis(posicao[anel], anel).map(({ valor, angulo }) => {
      const p = pontoNoAnel(angulo, raio * lado, lado);
      return (
        <View key={`${anel}-${valor}`} style={[estilos.casa, { left: p.x - CASA_DO_NUMERO / 2, top: p.y - CASA_DO_NUMERO / 2 }]}>
          {/* O texto acompanha a curva do anel. */}
          <Text style={[estilos.numero, { transform: [{ rotate: `${angulo - 90}deg` }] }]}>{String(valor).padStart(2, '0')}</Text>
        </View>
      );
    });

  // A bolinha é uma peça própria, sob os números. Trocar o fundo de cada número conforme ele
  // gira deixava o destaque quadrado no Android.
  const bolinha = (anel: Anel, raio: number) => (
    <Bolinha
      {...pontoNoAnel(ANGULO_DO_MARCADOR + desvio[anel] * ANEIS[anel].passo, raio * lado, lado)}
      valor={valorCircular(posicao[anel] + desvio[anel], ANEIS[anel].total)}
    />
  );

  const marcador = (rotulo: string, raio: number) => {
    const p = pontoNoAnel(ANGULO_DO_MARCADOR, raio * lado, lado);
    return (
      <View style={[estilos.marcador, { backgroundColor: destaque, left: p.x - 22, top: p.y - 13 }]}>
        <Text style={estilos.textoDoMarcador}>{rotulo}</Text>
      </View>
    );
  };

  const botao = RAIOS.botao * lado;
  return (
    <View style={{ width: lado, height: lado }}>
      <View style={StyleSheet.absoluteFill} {...gesto.panHandlers} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <Svg width={lado} height={lado}>
            {[RAIOS.linhaHora, RAIOS.linhaMinuto, RAIOS.linhaDeDentro].map((r) => (
              <Circle key={r} cx={lado} cy={lado} r={r * lado} stroke={cores.anel} strokeWidth={2} fill="none" />
            ))}
          </Svg>
          {bolinha('hora', RAIOS.numeroHora)}
          {bolinha('minuto', RAIOS.numeroMinuto)}
          {numeros('hora', RAIOS.numeroHora)}
          {numeros('minuto', RAIOS.numeroMinuto)}
          {marcador('HH', RAIOS.linhaHora)}
          {marcador('MM', RAIOS.linhaMinuto)}
        </View>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Confirmar hora"
        onPress={aoConfirmar}
        style={[estilos.confirmar, { width: botao, height: botao, borderTopLeftRadius: botao }]}
      >
        <IconePixel nome="confirmar" cor={cores.textoSobreCreme} ponto={5} />
      </Pressable>
    </View>
  );
}

const estilos = StyleSheet.create({
  casa: { position: 'absolute', width: CASA_DO_NUMERO, height: CASA_DO_NUMERO, borderRadius: CASA_DO_NUMERO / 2, alignItems: 'center', justifyContent: 'center' },
  numero: { fontFamily: fontes.texto, fontSize: 17, color: cores.creme },
  marcador: {
    position: 'absolute', width: 44, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center',
    transform: [{ rotate: '-45deg' }],
  },
  textoDoMarcador: { fontFamily: fontes.textoNegrito, fontSize: 12, letterSpacing: 1, color: cores.creme },
  confirmar: {
    position: 'absolute', right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center',
    paddingTop: 12, paddingLeft: 12, backgroundColor: cores.creme,
  },
});
