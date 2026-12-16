import { useEffect, useMemo, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, View } from 'react-native';

import { brilhoDoPonto, PONTOS } from '../../backend/regras/abertura';
import { cores } from '../tema/cores';

// Mesmo desenho do ícone do app (scripts/gerar-icones.js): anel de 28 pontos e um ponto creme no
// centro. Aqui as luzes correm pelo anel (regras/abertura.ts): uma cabeça acesa anda de ponto em
// ponto e deixa uma cauda que vai apagando. Raios em unidades de grade.
const RAIO_DO_ANEL = 10;
const RAIO_DO_PONTO = 1.15;
const RAIO_DO_CENTRO = 2.2;
const LIMITE = RAIO_DO_ANEL + RAIO_DO_PONTO;
const TAMANHO = 160; // dp
const UNIDADE = TAMANHO / (LIMITE * 2); // dp por unidade de grade
const VOLTA_MS = 1400;
const MINIMO_MS = 1500; // a animação aparece por uma volta inteira mesmo se o app abrir rápido
const SAIDA_MS = 300;
const PASSOS_POR_PONTO = 4; // resolução da curva de brilho de cada ponto

interface Props {
  cor: string; // cor de destaque escolhida nos ajustes
  pronto: boolean; // banco, fontes e ajustes carregados
  aoTerminar: () => void;
}

// Tela de abertura do app: as luzes correm pelo anel enquanto o app carrega, e a tela some com um
// esmaecer. A abertura nativa do Android não anima, então ela só mostra o preto e esta tela assume.
export function Abertura({ cor, pronto, aoTerminar }: Props) {
  const [volta] = useState(() => new Animated.Value(0)); // 0 a 1 = uma volta inteira
  const [opacidade] = useState(() => new Animated.Value(1));
  const [minimoPassou, setMinimoPassou] = useState(false);
  const [semMovimento, setSemMovimento] = useState(false);

  useEffect(() => {
    let ativo = true;
    AccessibilityInfo.isReduceMotionEnabled().then((reduzir) => {
      if (ativo) setSemMovimento(reduzir);
    });
    return () => {
      ativo = false;
    };
  }, []);

  useEffect(() => {
    if (semMovimento) return;
    const correr = Animated.loop(Animated.timing(volta, { toValue: 1, duration: VOLTA_MS, easing: Easing.linear, useNativeDriver: true }));
    correr.start();
    return () => correr.stop();
  }, [volta, semMovimento]);

  useEffect(() => {
    const espera = setTimeout(() => setMinimoPassou(true), semMovimento ? 0 : MINIMO_MS);
    return () => clearTimeout(espera);
  }, [semMovimento]);

  useEffect(() => {
    if (!pronto || !minimoPassou) return;
    Animated.timing(opacidade, { toValue: 0, duration: SAIDA_MS, useNativeDriver: true }).start(({ finished }) => finished && aoTerminar());
  }, [pronto, minimoPassou, opacidade, aoTerminar]);

  // Um brilho animado por ponto, todos amarrados ao mesmo valor `volta` e rodando no lado nativo.
  const pontos = useMemo(() => {
    const total = PONTOS * PASSOS_POR_PONTO;
    const entrada = Array.from({ length: total + 1 }, (_, k) => k / total);
    return Array.from({ length: PONTOS }, (_, i) => {
      const ang = -Math.PI / 2 + (i / PONTOS) * Math.PI * 2;
      const saida = entrada.map((f) => brilhoDoPonto(i, f * PONTOS));
      return {
        esquerda: TAMANHO / 2 + Math.cos(ang) * RAIO_DO_ANEL * UNIDADE - RAIO_DO_PONTO * UNIDADE,
        topo: TAMANHO / 2 + Math.sin(ang) * RAIO_DO_ANEL * UNIDADE - RAIO_DO_PONTO * UNIDADE,
        brilho: volta.interpolate({ inputRange: entrada, outputRange: saida }),
      };
    });
  }, [volta]);

  const diametro = RAIO_DO_PONTO * 2 * UNIDADE;
  const centro = RAIO_DO_CENTRO * 2 * UNIDADE;

  return (
    <Animated.View style={[estilos.tela, { opacity: opacidade }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={{ width: TAMANHO, height: TAMANHO }}>
        {pontos.map((p, i) => (
          <Animated.View
            key={i}
            style={{ position: 'absolute', left: p.esquerda, top: p.topo, width: diametro, height: diametro, borderRadius: diametro / 2, backgroundColor: cor, opacity: p.brilho }}
          />
        ))}
        <View
          style={{ position: 'absolute', left: (TAMANHO - centro) / 2, top: (TAMANHO - centro) / 2, width: centro, height: centro, borderRadius: centro / 2, backgroundColor: cores.creme }}
        />
      </View>
    </Animated.View>
  );
}

const estilos = StyleSheet.create({
  tela: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: cores.fundo, alignItems: 'center', justifyContent: 'center' },
});
