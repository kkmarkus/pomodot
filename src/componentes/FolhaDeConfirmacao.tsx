import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { cores } from '../tema/cores';
import { fontes } from '../tema/tipografia';
import { BotaoPrincipal } from './BotaoPrincipal';

interface Props {
  visivel: boolean;
  rotulo: string; // ex.: INICIAR FOCO · 25 MIN
  titulo: string;
  textoDoConfirmar: string;
  aoCancelar: () => void;
  aoConfirmar: () => void;
}

// Folha que sobe do fundo. `onRequestClose` faz o voltar do Android fechar a folha em vez da tela.
export function FolhaDeConfirmacao({ visivel, rotulo, titulo, textoDoConfirmar, aoCancelar, aoConfirmar }: Props) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visivel} transparent animationType="fade" statusBarTranslucent onRequestClose={aoCancelar}>
      <Pressable accessibilityLabel="Fechar" style={[StyleSheet.absoluteFill, estilos.fundo]} onPress={aoCancelar} />
      <View style={[estilos.folha, { paddingBottom: Math.max(insets.bottom, 20) }]} accessibilityViewIsModal>
        <Text style={estilos.rotulo}>{rotulo}</Text>
        <Text style={estilos.titulo}>{titulo}</Text>
        <View style={estilos.botoes}>
          <View style={estilos.botao}>
            <BotaoPrincipal rotulo="CANCELAR" variante="secundario" aoPressionar={aoCancelar} />
          </View>
          <View style={estilos.botao}>
            <BotaoPrincipal rotulo={textoDoConfirmar} aoPressionar={aoConfirmar} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const estilos = StyleSheet.create({
  fundo: { backgroundColor: cores.veu },
  folha: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    gap: 14,
    paddingTop: 20,
    paddingHorizontal: 16,
    backgroundColor: cores.card,
    borderTopWidth: 1,
    borderColor: cores.borda,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
  },
  rotulo: { fontFamily: fontes.texto, fontSize: 11, letterSpacing: 1.5, color: cores.textoSecundario },
  titulo: { fontFamily: fontes.texto, fontSize: 20, color: cores.creme },
  botoes: { flexDirection: 'row', gap: 10 },
  botao: { flex: 1 },
});
