import { useEffect, useState } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';

import { cores } from '../tema/cores';
import { paletas, type IdPaleta } from '../tema/paletas';

const CASA = 44;

// As opções de cor lado a lado; o anel creme desliza até a escolhida.
export function SeletorDeCor({ valor, aoMudar }: { valor: IdPaleta; aoMudar: (id: IdPaleta) => void }) {
  const indice = paletas.findIndex((p) => p.id === valor);
  const [posicao] = useState(() => new Animated.Value(indice));
  const [largura, setLargura] = useState(0);
  // Seis casas espalhadas pela largura do card: o passo do anel sai do que sobra entre elas.
  const passo = largura > 0 ? (largura - CASA) / (paletas.length - 1) : 0;

  useEffect(() => {
    Animated.timing(posicao, { toValue: indice, duration: 200, useNativeDriver: true }).start();
  }, [indice, posicao]);

  return (
    <View style={estilos.linha} onLayout={(e) => setLargura(e.nativeEvent.layout.width)} accessibilityRole="radiogroup" accessibilityLabel="Cor de destaque">
      {passo > 0 && (
        <Animated.View
          pointerEvents="none"
          style={[estilos.anel, { transform: [{ translateX: posicao.interpolate({ inputRange: [0, 1], outputRange: [0, passo] }) }] }]}
        />
      )}
      {paletas.map((p) => (
        <Pressable
          key={p.id}
          accessibilityRole="radio"
          accessibilityState={{ checked: p.id === valor }}
          accessibilityLabel={p.nome}
          onPress={() => aoMudar(p.id)}
          style={estilos.casa}
        >
          <View style={[estilos.cor, { backgroundColor: p.destaque }]} />
        </Pressable>
      ))}
    </View>
  );
}

const estilos = StyleSheet.create({
  linha: { flexDirection: 'row', justifyContent: 'space-between' },
  anel: { position: 'absolute', left: 0, top: 0, width: CASA, height: CASA, borderRadius: CASA / 2, borderWidth: 2, borderColor: cores.creme },
  casa: { width: CASA, height: CASA, alignItems: 'center', justifyContent: 'center' },
  cor: { width: 30, height: 30, borderRadius: 15 },
});
