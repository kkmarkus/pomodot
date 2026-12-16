import type { ReactNode } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { cores } from '../tema/cores';
import { fontes } from '../tema/tipografia';
import { BotaoPrincipal } from './BotaoPrincipal';

interface Props {
  rotulo: string;
  aoCancelar: () => void;
  aoConfirmar?: () => void; // sem confirmar, escolher um item já fecha
  children: ReactNode;
}

// Folha que sobe do fundo, base dos seletores. `onRequestClose` faz o voltar do Android fechar só ela.
export function FolhaInferior({ rotulo, aoCancelar, aoConfirmar, children }: Props) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent onRequestClose={aoCancelar}>
      <Pressable accessibilityLabel="Fechar" style={[StyleSheet.absoluteFill, estilos.fundo]} onPress={aoCancelar} />
      <View style={[estilos.folha, { paddingBottom: Math.max(insets.bottom, 20) }]} accessibilityViewIsModal>
        <Text style={estilos.rotulo}>{rotulo}</Text>
        {children}
        <View style={estilos.botoes}>
          <View style={estilos.botao}>
            <BotaoPrincipal rotulo="CANCELAR" variante="secundario" aoPressionar={aoCancelar} />
          </View>
          {aoConfirmar && (
            <View style={estilos.botao}>
              <BotaoPrincipal rotulo="OK" aoPressionar={aoConfirmar} />
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
}

const estilos = StyleSheet.create({
  fundo: { backgroundColor: cores.veu },
  folha: {
    position: 'absolute', left: 0, right: 0, bottom: 0, gap: 14, paddingTop: 20, paddingHorizontal: 16,
    backgroundColor: cores.card, borderTopWidth: 1, borderColor: cores.borda,
    borderTopLeftRadius: 28, borderTopRightRadius: 28,
  },
  rotulo: { fontFamily: fontes.texto, fontSize: 11, letterSpacing: 1.5, color: cores.textoSecundario },
  botoes: { flexDirection: 'row', gap: 10 },
  botao: { flex: 1 },
});
