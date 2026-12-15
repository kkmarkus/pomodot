import { useEffect, useState } from 'react';
import { Animated, Pressable, StyleSheet } from 'react-native';

import { useDestaque } from '../contexto/AjustesContexto';
import { cores } from '../tema/cores';

const CURSO = 18; // quanto a bolinha anda de desligado para ligado

interface Props {
  rotulo: string; // nome do ajuste para o leitor de tela
  ligado: boolean;
  aoMudar: (ligado: boolean) => void;
}

export function Interruptor({ rotulo, ligado, aoMudar }: Props) {
  const destaque = useDestaque();
  const [posicao] = useState(() => new Animated.Value(ligado ? 1 : 0));

  useEffect(() => {
    Animated.timing(posicao, { toValue: ligado ? 1 : 0, duration: 180, useNativeDriver: true }).start();
  }, [ligado, posicao]);

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: ligado }}
      accessibilityLabel={rotulo}
      onPress={() => aoMudar(!ligado)}
      style={estilos.area}
    >
      <Animated.View style={[estilos.trilho, ligado && { backgroundColor: destaque }]}>
        <Animated.View
          style={[estilos.bolinha, ligado && estilos.bolinhaLigada, { transform: [{ translateX: posicao.interpolate({ inputRange: [0, 1], outputRange: [0, CURSO] }) }] }]}
        />
      </Animated.View>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  // A área de toque (52 dp) passa 4 dp da margem do card: o desenho fica alinhado às outras ações da linha.
  area: { width: 52, height: 44, alignItems: 'center', justifyContent: 'center', marginRight: -4 },
  trilho: { width: 44, height: 26, borderRadius: 13, padding: 3, backgroundColor: cores.pontoVazio },
  bolinha: { width: 20, height: 20, borderRadius: 10, backgroundColor: cores.decorativo },
  bolinhaLigada: { backgroundColor: cores.creme },
});
