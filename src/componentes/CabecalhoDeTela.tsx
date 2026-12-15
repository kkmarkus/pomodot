import type { ReactNode } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { cores } from '../tema/cores';
import { espaco } from '../tema/espaco';
import { fontes } from '../tema/tipografia';

interface Props {
  titulo: string;
  direita?: ReactNode; // data, contagem, alternador, botão de fechar...
  estilo?: StyleProp<ViewStyle>;
}

// Cabeçalho único das telas: uma linha de 52 dp com o título centrado na vertical, que começa logo
// abaixo da barra de status (quem o usa soma `insets.top` acima). Não tem margem lateral nem espaço
// embaixo: os dois vêm do contêiner (abas que rolam já têm `paddingHorizontal` e `gap`; quando o
// `gap` é maior que `espaco.baixoDoCabecalho`, a tela passa um `marginBottom` negativo).
export function CabecalhoDeTela({ titulo, direita, estilo }: Props) {
  return (
    <View style={estilo}>
      <View style={estilos.linha}>
        <Text style={estilos.titulo} accessibilityRole="header">
          {titulo}
        </Text>
        {direita}
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  linha: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: espaco.linhaDoCabecalho },
  titulo: { fontFamily: fontes.textoNegrito, fontSize: 18, letterSpacing: 1, color: cores.creme },
});
