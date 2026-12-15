import { useEffect, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';

import { cores } from '../tema/cores';
import { fontes } from '../tema/tipografia';
import { useDestaque } from '../contexto/AjustesContexto';

const LARGURA = 72;

interface Props<T extends string> {
  rotulo: string; // nome do grupo para o leitor de tela
  opcoes: { valor: T; rotulo: string }[];
  valor: T;
  aoMudar: (valor: T) => void;
  cheio?: boolean; // ocupa a largura toda, em partes iguais
}

// Uma cápsula só, com a pílula de destaque deslizando até a opção, como na navegação.
export function Alternador<T extends string>({ rotulo, opcoes, valor, aoMudar, cheio = false }: Props<T>) {
  const indice = opcoes.findIndex((o) => o.valor === valor);
  const destaque = useDestaque();
  const [posicao] = useState(() => new Animated.Value(indice));
  const [larguraTotal, setLarguraTotal] = useState(0);
  // Dentro da cápsula sobram a largura menos borda (2) e folga (6).
  const largura = cheio ? Math.max(0, (larguraTotal - 8) / opcoes.length) : LARGURA;

  useEffect(() => {
    Animated.timing(posicao, { toValue: indice, duration: 180, useNativeDriver: true }).start();
  }, [indice, posicao]);

  return (
    <View
      style={estilos.capsula}
      accessibilityRole="radiogroup"
      accessibilityLabel={rotulo}
      onLayout={cheio ? (e) => setLarguraTotal(e.nativeEvent.layout.width) : undefined}
    >
      <Animated.View
        pointerEvents="none"
        style={[estilos.pilula, { width: largura, backgroundColor: destaque, transform: [{ translateX: posicao.interpolate({ inputRange: [0, 1], outputRange: [0, largura] }) }] }]}
      />
      {opcoes.map((o) => (
        <Pressable
          key={o.valor}
          accessibilityRole="radio"
          accessibilityState={{ checked: o.valor === valor }}
          onPress={() => aoMudar(o.valor)}
          style={[estilos.opcao, cheio ? estilos.opcaoCheia : { width: LARGURA }]}
        >
          <Text style={[estilos.rotulo, o.valor === valor && estilos.rotuloEscolhido]}>{o.rotulo}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const estilos = StyleSheet.create({
  capsula: { flexDirection: 'row', padding: 3, borderRadius: 26, borderWidth: 1, borderColor: cores.borda, backgroundColor: cores.card },
  pilula: { position: 'absolute', top: 3, left: 3, height: 44, borderRadius: 22 },
  opcao: { height: 44, alignItems: 'center', justifyContent: 'center' },
  opcaoCheia: { flex: 1 },
  rotulo: { fontFamily: fontes.textoNegrito, fontSize: 11, letterSpacing: 1, color: cores.textoSecundario },
  rotuloEscolhido: { color: cores.creme },
});
