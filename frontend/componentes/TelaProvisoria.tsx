// PROVISÓRIO (Etapa 3): tela vazia com botões para testar a navegação no aparelho.
import { router, type Href } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { cores } from '../tema/cores';
import { fontes } from '../tema/tipografia';

interface Props {
  nome: string;
  irPara?: { rotulo: string; rota: Href }[];
  voltar?: boolean;
  detalhe?: string; // mostra o que a tela recebeu pela rota, para conferir a navegação
}

export function TelaProvisoria({ nome, irPara = [], voltar, detalhe }: Props) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[estilos.tela, { paddingTop: insets.top + 24 }]}>
      <Text style={estilos.rotulo}>{nome}</Text>
      {detalhe !== undefined && <Text style={estilos.texto}>{detalhe}</Text>}
      {irPara.map((d) => (
        <Pressable key={d.rotulo} style={estilos.botao} onPress={() => router.push(d.rota)}>
          <Text style={estilos.texto}>{d.rotulo}</Text>
        </Pressable>
      ))}
      {voltar && (
        <Pressable style={estilos.botao} onPress={() => router.back()}>
          <Text style={estilos.texto}>VOLTAR</Text>
        </Pressable>
      )}
    </View>
  );
}

const estilos = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo, paddingHorizontal: 16, gap: 12 },
  rotulo: { fontFamily: fontes.texto, fontSize: 11, letterSpacing: 1.5, color: cores.textoSecundario },
  botao: { minHeight: 48, justifyContent: 'center', backgroundColor: cores.card, borderColor: cores.borda, borderWidth: 1, borderRadius: 20, paddingHorizontal: 16 },
  texto: { fontFamily: fontes.texto, fontSize: 13, color: cores.creme },
});
