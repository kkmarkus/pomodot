import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { cores } from '../tema/cores';
import { fontes } from '../tema/tipografia';
import { Card } from './Card';

interface Props {
  rotulo: string;
  vazio?: boolean; // contorno tracejado: o parser não achou nada para este campo
  largo?: boolean; // ocupa a linha inteira da grade
  estilo?: StyleProp<ViewStyle>;
  children: ReactNode;
  aoPressionar?: () => void; // o card inteiro abre a edição
  aoTirar?: () => void; // mostra TIRAR ao lado do rótulo
}

export function CardDeCampo({ rotulo, vazio = false, largo = false, estilo, children, aoPressionar, aoTirar }: Props) {
  const tamanho = largo ? estilos.largo : estilos.meio;
  const card = (
    <Card estilo={[estilos.card, aoPressionar ? estilos.preenche : tamanho, vazio && estilos.vazio, estilo]}>
      <View style={estilos.topo}>
        <Text style={estilos.rotulo}>{rotulo}</Text>
        {aoTirar && (
          <Pressable accessibilityRole="button" accessibilityLabel={`Tirar ${rotulo.toLowerCase()}`} onPress={aoTirar} hitSlop={14}>
            <Text style={estilos.tirar}>TIRAR</Text>
          </Pressable>
        )}
      </View>
      {children}
    </Card>
  );
  if (!aoPressionar) return card;
  return (
    <Pressable accessibilityRole="button" accessibilityHint="Toque para editar" onPress={aoPressionar} style={tamanho}>
      {card}
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  card: { gap: 8, paddingVertical: 12, paddingHorizontal: 14 },
  largo: { width: '100%' },
  meio: { flexBasis: '45%', flexGrow: 1 },
  preenche: { flexGrow: 1 },
  topo: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  tirar: { fontFamily: fontes.textoNegrito, fontSize: 10, letterSpacing: 1, color: cores.creme },
  vazio: { borderStyle: 'dashed', borderColor: cores.anel },
  rotulo: { fontFamily: fontes.texto, fontSize: 10, letterSpacing: 1.5, color: cores.textoSecundario },
});
