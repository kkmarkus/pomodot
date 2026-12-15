import { Pressable, StyleSheet } from 'react-native';

import { cores } from '../tema/cores';
import { IconePixel } from './IconePixel';
import { useReservaDaNavegacao } from './Navegacao';

export const TAMANHO_DO_BOTAO = 56;
export const MARGEM_DO_BOTAO = 16;
// Distância entre a cápsula de navegação e o botão (e o aviso que o acompanha).
export const FOLGA_SOBRE_A_NAVEGACAO = 8;

// Fica logo acima da cápsula de navegação, que flutua sobre a tela.
export function BotaoFlutuante({ rotulo, aoPressionar }: { rotulo: string; aoPressionar: () => void }) {
  const reserva = useReservaDaNavegacao();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={rotulo}
      onPress={aoPressionar}
      style={({ pressed }) => [estilos.botao, { bottom: FOLGA_SOBRE_A_NAVEGACAO + reserva }, pressed && estilos.pressionado]}
    >
      <IconePixel nome="mais" cor={cores.textoSobreCreme} />
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  botao: {
    position: 'absolute',
    right: MARGEM_DO_BOTAO,
    width: TAMANHO_DO_BOTAO,
    height: TAMANHO_DO_BOTAO,
    borderRadius: TAMANHO_DO_BOTAO / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: cores.creme,
  },
  pressionado: { opacity: 0.85 },
});
