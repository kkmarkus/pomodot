import { Pressable, StyleSheet } from 'react-native';

import { cores } from '../tema/cores';
import { IconePixel } from './IconePixel';

export const TAMANHO_DO_BOTAO = 56;
export const MARGEM_DO_BOTAO = 16;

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
    right: MARGEM_DO_BOTAO,
    bottom: MARGEM_DO_BOTAO,
    width: TAMANHO_DO_BOTAO,
    height: TAMANHO_DO_BOTAO,
    borderRadius: TAMANHO_DO_BOTAO / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: cores.creme,
  },
  pressionado: { opacity: 0.85 },
});
