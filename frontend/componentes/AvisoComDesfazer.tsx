import { Pressable, StyleSheet, Text, View } from 'react-native';

import { cores } from '../tema/cores';
import { fontes } from '../tema/tipografia';
import { FOLGA_SOBRE_A_NAVEGACAO, MARGEM_DO_BOTAO, TAMANHO_DO_BOTAO } from './BotaoFlutuante';
import { useReservaDaNavegacao } from './Navegacao';

// Aviso curto na parte de baixo, com a ação DESFAZER. Quem o usa decide por quanto tempo
// ele fica (5 s no caso de concluir tarefa).
export function AvisoComDesfazer({ mensagem, aoDesfazer }: { mensagem: string; aoDesfazer?: () => void }) {
  const reserva = useReservaDaNavegacao();
  return (
    <View style={[estilos.aviso, { bottom: FOLGA_SOBRE_A_NAVEGACAO + reserva }]} accessibilityLiveRegion="polite">
      <Text style={estilos.mensagem}>{mensagem}</Text>
      {aoDesfazer && (
        <Pressable accessibilityRole="button" onPress={aoDesfazer} style={estilos.botao}>
          <Text style={estilos.textoDoBotao}>DESFAZER</Text>
        </Pressable>
      )}
    </View>
  );
}

const estilos = StyleSheet.create({
  aviso: {
    position: 'absolute',
    left: 16,
    right: MARGEM_DO_BOTAO + TAMANHO_DO_BOTAO + 12, // ao lado do +, sem cobri-lo
    minHeight: TAMANHO_DO_BOTAO,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: cores.creme,
    borderRadius: 16,
    paddingLeft: 16,
    paddingRight: 6,
  },
  mensagem: { flexShrink: 1, fontFamily: fontes.texto, fontSize: 13, color: cores.textoSobreCreme },
  botao: { height: 44, justifyContent: 'center', paddingHorizontal: 12 },
  textoDoBotao: { fontFamily: fontes.textoNegrito, fontSize: 13, letterSpacing: 1, color: cores.textoSobreCreme },
});
