import { useState } from 'react';
import { Animated, PanResponder, Pressable, StyleSheet, Text, useWindowDimensions, View, type ViewProps } from 'react-native';

import { cores } from '../tema/cores';
import { fontes } from '../tema/tipografia';
import { IconePixel } from './IconePixel';

const DISTANCIA_PARA_DISPENSAR = 100;
const VELOCIDADE_PARA_DISPENSAR = 0.8;

interface Props {
  titulo: string; // ex.: 2 TAREFAS ATRASADAS
  detalhe: string;
  aoAbrir: () => void;
  aoDispensar: () => void;
  // Enquanto o dedo está no card, as abas não podem trocar por arrasto.
  travaDasAbas: Pick<ViewProps, 'onTouchStart' | 'onTouchEnd' | 'onTouchCancel'>;
}

export function CardDeAtraso({ titulo, detalhe, aoAbrir, aoDispensar, travaDasAbas }: Props) {
  const { width } = useWindowDimensions();
  const [x] = useState(() => new Animated.Value(0));
  // Criado uma vez: quem usa o card troca a `key` quando muda o que há para dispensar.
  const [gesto] = useState(() => {
    const voltar = () => Animated.spring(x, { toValue: 0, useNativeDriver: true }).start();
    return PanResponder.create({
      // Captura: o gesto na horizontal ganha dos botões de dentro do card.
      onMoveShouldSetPanResponderCapture: (_, g) => Math.abs(g.dx) > 8 && Math.abs(g.dx) > Math.abs(g.dy),
      onPanResponderTerminationRequest: () => false,
      onPanResponderMove: (_, g) => x.setValue(g.dx),
      onPanResponderTerminate: voltar,
      onPanResponderRelease: (_, g) => {
        const longe = Math.abs(g.dx) > DISTANCIA_PARA_DISPENSAR;
        const rapido = Math.abs(g.vx) > VELOCIDADE_PARA_DISPENSAR && g.vx * g.dx > 0;
        if (!longe && !rapido) return voltar();
        Animated.timing(x, { toValue: Math.sign(g.dx) * width, duration: 160, useNativeDriver: true }).start(aoDispensar);
      },
    });
  });

  return (
    <View {...travaDasAbas}>
      <Animated.View
        {...gesto.panHandlers}
        accessibilityRole="alert"
        style={[estilos.card, { transform: [{ translateX: x }], opacity: x.interpolate({ inputRange: [-width, 0, width], outputRange: [0, 1, 0] }) }]}
      >
        <Pressable accessibilityRole="button" onPress={aoAbrir} style={estilos.textos}>
          <Text style={estilos.titulo}>{titulo}</Text>
          <Text style={estilos.detalhe} numberOfLines={1}>{detalhe}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Dispensar aviso" onPress={aoDispensar} style={estilos.fechar}>
          <IconePixel nome="fechar" cor={cores.textoSobreCreme} />
        </Pressable>
      </Animated.View>
    </View>
  );
}

const estilos = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', borderRadius: 20, backgroundColor: cores.creme, paddingLeft: 16, paddingRight: 6 },
  textos: { flex: 1, minHeight: 60, justifyContent: 'center', gap: 2 },
  titulo: { fontFamily: fontes.textoNegrito, fontSize: 11, letterSpacing: 1.5, color: cores.textoSobreCreme },
  detalhe: { fontFamily: fontes.texto, fontSize: 12, color: cores.textoSobreCreme },
  fechar: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
