import { Pressable, StyleSheet, Text, View } from 'react-native';

import { cores } from '../tema/cores';
import { fontes } from '../tema/tipografia';

// Aviso curto na parte de baixo, com a ação DESFAZER. Quem o usa decide por quanto tempo
// ele fica (5 s no caso de concluir tarefa).
export function AvisoComDesfazer({ mensagem, aoDesfazer }: { mensagem: string; aoDesfazer: () => void }) {
  return (
    <View style={estilos.aviso} accessibilityLiveRegion="polite">
      <Text style={estilos.mensagem}>{mensagem}</Text>
      <Pressable accessibilityRole="button" onPress={aoDesfazer} style={estilos.botao}>
        <Text style={estilos.textoDoBotao}>DESFAZER</Text>
      </Pressable>
    </View>
  );
}

const estilos = StyleSheet.create({
  aviso: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 16,
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: cores.creme,
    borderRadius: 16,
    paddingLeft: 16,
    paddingRight: 6,
  },
  mensagem: { fontFamily: fontes.texto, fontSize: 13, color: cores.textoSobreCreme },
  botao: { height: 44, justifyContent: 'center', paddingHorizontal: 12 },
  textoDoBotao: { fontFamily: fontes.textoNegrito, fontSize: 13, letterSpacing: 1, color: cores.textoSobreCreme },
});
