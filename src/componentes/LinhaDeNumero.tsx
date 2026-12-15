import { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';

import { LIMITES, somarPasso, type AjusteNumerico } from '../regras/ajustes';
import { cores } from '../tema/cores';
import { fontes } from '../tema/tipografia';
import { IconePixel } from './IconePixel';

interface Props {
  chave: AjusteNumerico;
  nome: string;
  unidade: string;
  valor: number;
  aoMudar: (valor: number) => void;
}

// Nome do ajuste, − número +. O número entra deslizando do lado para onde o valor foi.
export function LinhaDeNumero({ chave, nome, unidade, valor, aoMudar }: Props) {
  const [desloca] = useState(() => new Animated.Value(0));
  const [sentido, setSentido] = useState<1 | -1>(1);

  const anterior = useRef(valor);

  useEffect(() => {
    if (anterior.current === valor) return; // ao abrir a tela nada mudou: os números ficam parados
    anterior.current = valor;
    desloca.setValue(1);
    Animated.timing(desloca, { toValue: 0, duration: 160, useNativeDriver: true }).start();
  }, [valor, desloca]);

  const botao = (direcao: 1 | -1) => {
    const parado = direcao === -1 ? valor <= LIMITES[chave].min : valor >= LIMITES[chave].max;
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${direcao === 1 ? 'Aumentar' : 'Diminuir'} ${nome.toLowerCase()}`}
        accessibilityState={{ disabled: parado }}
        disabled={parado}
        onPress={() => {
          setSentido(direcao);
          aoMudar(somarPasso(chave, valor, direcao));
        }}
        style={[estilos.passo, parado && estilos.parado]}
      >
        <IconePixel nome={direcao === 1 ? 'mais' : 'menos'} cor={cores.creme} />
      </Pressable>
    );
  };

  return (
    <View style={estilos.linha}>
      <Text style={estilos.nome}>{nome}</Text>
      <View style={estilos.controle}>
        {botao(-1)}
        <View style={estilos.valor} accessible accessibilityLiveRegion="polite" accessibilityLabel={`${nome}: ${valor} ${unidade}`}>
          <Animated.Text
            style={[
              estilos.numero,
              {
                opacity: desloca.interpolate({ inputRange: [0, 1], outputRange: [1, 0.2] }),
                transform: [{ translateY: desloca.interpolate({ inputRange: [0, 1], outputRange: [0, sentido * 10] }) }],
              },
            ]}
          >
            {valor}
          </Animated.Text>
          <Text style={estilos.unidade}>{unidade}</Text>
        </View>
        {botao(1)}
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  linha: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, minHeight: 56, paddingLeft: 16, paddingRight: 8 },
  nome: { flex: 1, fontFamily: fontes.texto, fontSize: 13, color: cores.creme },
  controle: { flexDirection: 'row', alignItems: 'center' },
  passo: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  parado: { opacity: 0.3 },
  valor: { width: 72, flexDirection: 'row', alignItems: 'baseline', justifyContent: 'center', gap: 4, overflow: 'hidden' },
  numero: { fontFamily: fontes.numero, fontSize: 22, color: cores.creme },
  unidade: { fontFamily: fontes.texto, fontSize: 10, color: cores.textoSecundario },
});
