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
}

// Uma cápsula só, com a pílula de destaque deslizando até a opção, como na navegação.
export function Alternador<T extends string>({ rotulo, opcoes, valor, aoMudar }: Props<T>) {
  const indice = opcoes.findIndex((o) => o.valor === valor);
  const destaque = useDestaque();
  const [posicao] = useState(() => new Animated.Value(indice));

  useEffect(() => {
    Animated.timing(posicao, { toValue: indice, duration: 180, useNativeDriver: true }).start();
  }, [indice, posicao]);

  return (
    <View style={estilos.capsula} accessibilityRole="radiogroup" accessibilityLabel={rotulo}>
      <Animated.View
        pointerEvents="none"
        style={[estilos.pilula, { backgroundColor: destaque, transform: [{ translateX: posicao.interpolate({ inputRange: [0, 1], outputRange: [0, LARGURA] }) }] }]}
      />
      {opcoes.map((o) => (
        <Pressable
          key={o.valor}
          accessibilityRole="radio"
          accessibilityState={{ checked: o.valor === valor }}
          onPress={() => aoMudar(o.valor)}
          style={estilos.opcao}
        >
          <Text style={[estilos.rotulo, o.valor === valor && estilos.rotuloEscolhido]}>{o.rotulo}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const estilos = StyleSheet.create({
  capsula: { flexDirection: 'row', padding: 3, borderRadius: 26, borderWidth: 1, borderColor: cores.borda, backgroundColor: cores.card },
  pilula: { position: 'absolute', top: 3, left: 3, width: LARGURA, height: 44, borderRadius: 22 },
  opcao: { width: LARGURA, height: 44, alignItems: 'center', justifyContent: 'center' },
  rotulo: { fontFamily: fontes.textoNegrito, fontSize: 11, letterSpacing: 1, color: cores.textoSecundario },
  rotuloEscolhido: { color: cores.creme },
});
