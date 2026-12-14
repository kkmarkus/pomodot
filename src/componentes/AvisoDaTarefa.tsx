import { Pressable, StyleSheet, Text, View } from 'react-native';

import { cores } from '../tema/cores';
import { fontes } from '../tema/tipografia';
import { Card } from './Card';

interface Props {
  mensagem: string;
  rotuloDaSugestao?: string; // sem sugestão, só resta corrigir o texto
  aoUsar: () => void;
  aoCorrigir: () => void;
}

export function AvisoDaTarefa({ mensagem, rotuloDaSugestao, aoUsar, aoCorrigir }: Props) {
  const botao = (rotulo: string, aoPressionar: () => void) => (
    <Pressable accessibilityRole="button" onPress={aoPressionar} style={estilos.botao}>
      <Text style={estilos.textoDoBotao}>{rotulo}</Text>
    </Pressable>
  );
  return (
    <Card variante="creme" estilo={estilos.card}>
      <View accessibilityRole="alert" style={estilos.texto}>
        <Text style={estilos.titulo}>ATENÇÃO</Text>
        <Text style={estilos.mensagem}>{mensagem}</Text>
      </View>
      <View style={estilos.botoes}>
        {rotuloDaSugestao && botao(rotuloDaSugestao, aoUsar)}
        {botao('CORRIGIR', aoCorrigir)}
      </View>
    </Card>
  );
}

const estilos = StyleSheet.create({
  card: { gap: 10 },
  texto: { gap: 4 },
  titulo: { fontFamily: fontes.textoNegrito, fontSize: 11, letterSpacing: 1.5, color: cores.textoSobreCreme },
  mensagem: { fontFamily: fontes.texto, fontSize: 13, lineHeight: 19, color: cores.textoSobreCreme },
  botoes: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  botao: { height: 44, borderRadius: 22, paddingHorizontal: 14, justifyContent: 'center', backgroundColor: cores.textoSobreCreme },
  textoDoBotao: { fontFamily: fontes.textoNegrito, fontSize: 11, letterSpacing: 1, color: cores.creme },
});
