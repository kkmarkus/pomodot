import { Pressable, StyleSheet } from 'react-native';

import { cores } from '../tema/cores';
import { IconePixel } from './IconePixel';

export function BotaoFlutuante({ rotulo, aoPressionar }: { rotulo: string; aoPressionar: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={rotulo} onPress={aoPressionar} style={({ pressed }) => [estilos.botao, pressed && estilos.pressionado]}>
      <IconePixel nome="mais" cor={cores.textoSobreCreme} />
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  botao: {
    position: 'absolute',
    right: 16,
    bottom: 16,
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: cores.creme,
  },
  pressionado: { opacity: 0.85 },
});
