import { useEffect, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';

import { cores } from '../tema/cores';
import { fontes } from '../tema/tipografia';
import { useDestaque } from '../contexto/AjustesContexto';

const LARGURA = 72;
const LARGURA_COMPACTA = 56;

interface Props<T extends string> {
  rotulo: string; // nome do grupo para o leitor de tela
  opcoes: { valor: T; rotulo: string }[];
  valor: T;
  aoMudar: (valor: T) => void;
  cheio?: boolean; // ocupa a largura toda, em partes iguais
  compacto?: boolean; // menor, para o canto de um cabeçalho
}

// Uma cápsula só, com a pílula de destaque deslizando até a opção, como na navegação.
export function Alternador<T extends string>({ rotulo, opcoes, valor, aoMudar, cheio = false, compacto = false }: Props<T>) {
  const indice = opcoes.findIndex((o) => o.valor === valor);
  const destaque = useDestaque();
  const [posicao] = useState(() => new Animated.Value(indice));
  const [larguraTotal, setLarguraTotal] = useState(0);
  // Dentro da cápsula sobram a largura menos borda (2) e folga (6).
  const fixa = compacto ? LARGURA_COMPACTA : LARGURA;
  const largura = cheio ? Math.max(0, (larguraTotal - 8) / opcoes.length) : fixa;
  const altura = compacto ? 30 : 44;
  const folga = compacto ? 2 : 3; // entre a cápsula e a pílula

  useEffect(() => {
    Animated.timing(posicao, { toValue: indice, duration: 180, useNativeDriver: true }).start();
  }, [indice, posicao]);

  return (
    <View
      style={[estilos.capsula, compacto && estilos.capsulaCompacta]}
      accessibilityRole="radiogroup"
      accessibilityLabel={rotulo}
      onLayout={cheio ? (e) => setLarguraTotal(e.nativeEvent.layout.width) : undefined}
    >
      <Animated.View
        pointerEvents="none"
        style={[estilos.pilula, { top: folga, left: folga, width: largura, height: altura, borderRadius: altura / 2, backgroundColor: destaque, transform: [{ translateX: posicao.interpolate({ inputRange: [0, 1], outputRange: [0, largura] }) }] }]}
      />
      {opcoes.map((o) => (
        <Pressable
          key={o.valor}
          accessibilityRole="radio"
          accessibilityState={{ checked: o.valor === valor }}
          onPress={() => aoMudar(o.valor)}
          hitSlop={compacto ? { top: 7, bottom: 7 } : undefined} // a área de toque continua com 44 dp
          style={[estilos.opcao, { height: altura }, cheio ? estilos.opcaoCheia : { width: fixa }]}
        >
          <Text style={[estilos.rotulo, compacto && estilos.rotuloCompacto, o.valor === valor && estilos.rotuloEscolhido]}>{o.rotulo}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const estilos = StyleSheet.create({
  capsula: { flexDirection: 'row', padding: 3, borderRadius: 26, borderWidth: 1, borderColor: cores.borda, backgroundColor: cores.card },
  capsulaCompacta: { padding: 2 },
  pilula: { position: 'absolute' },
  opcao: { alignItems: 'center', justifyContent: 'center' },
  opcaoCheia: { flex: 1 },
  rotulo: { fontFamily: fontes.textoNegrito, fontSize: 11, letterSpacing: 1, color: cores.textoSecundario },
  rotuloCompacto: { fontSize: 10 },
  rotuloEscolhido: { color: cores.creme },
});
