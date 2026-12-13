import { Pressable, StyleSheet, Text } from 'react-native';

import { cores } from '../tema/cores';
import { destaquePadrao } from '../tema/paletas';
import { fontes } from '../tema/tipografia';

interface Props {
  rotulo: string;
  selecionado?: boolean;
  aoPressionar: () => void;
}

// 36 px de altura visual + 4 px de folga em cima e embaixo = 44 px de área de toque.
export function Chip({ rotulo, selecionado = false, aoPressionar }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: selecionado }}
      hitSlop={{ top: 4, bottom: 4 }}
      onPress={aoPressionar}
      style={[estilos.chip, selecionado && estilos.selecionado]}
    >
      <Text style={[estilos.rotulo, selecionado && estilos.rotuloSelecionado]}>{rotulo}</Text>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  chip: {
    height: 36,
    paddingHorizontal: 12,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: cores.bordaForte,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selecionado: { backgroundColor: destaquePadrao, borderColor: destaquePadrao },
  rotulo: { fontFamily: fontes.textoNegrito, fontSize: 11, letterSpacing: 1, color: cores.textoSecundario },
  rotuloSelecionado: { color: cores.creme },
});
