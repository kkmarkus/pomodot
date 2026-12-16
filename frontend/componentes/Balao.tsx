import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { cores } from '../tema/cores';
import { fontes } from '../tema/tipografia';

const VAO = 10; // entre o balão e quem o abriu
const LARGURA_DA_SETA = 18;
const ALTURA_DA_SETA = 10;

// Onde está quem abriu o balão, dentro da tela que o mostra.
export interface AlvoDoBalao {
  topo: number;
  altura: number;
  alturaDaTela: number;
}

interface Props {
  titulo: string;
  itens: string[];
  alvo: AlvoDoBalao;
  topoLivre: number; // o balão não passa daqui (barra de status)
  centroDaSeta: number; // distância do meio da seta até a borda direita do balão
  aoFechar: () => void;
}

// Explicação flutuante com uma seta apontando para quem a abriu. Um toque em qualquer lugar fecha.
export function Balao({ titulo, itens, alvo, topoLivre, centroDaSeta, aoFechar }: Props) {
  const [altura, setAltura] = useState<number | null>(null);
  // Fica em cima; se não couber, embaixo. Invisível até saber a própria altura.
  const emCima = altura !== null && alvo.topo - VAO - altura >= topoLivre;
  const lugar = altura === null
    ? { top: 0, opacity: 0 }
    : emCima
      ? { bottom: alvo.alturaDaTela - alvo.topo + VAO, borderBottomRightRadius: 10 }
      : { top: alvo.topo + alvo.altura + VAO, borderTopRightRadius: 10 };

  return (
    <Pressable style={StyleSheet.absoluteFill} onPress={aoFechar} accessibilityRole="button" accessibilityLabel={`${titulo}. ${itens.join(' ')} Tocar para fechar.`}>
      <View style={[estilos.balao, lugar]} onLayout={(e) => setAltura(e.nativeEvent.layout.height)}>
        {/* Um triângulo que entra 1 dp no balão: encostado, ficaria um fio entre os dois. */}
        <Svg
          width={LARGURA_DA_SETA}
          height={ALTURA_DA_SETA}
          style={[estilos.seta, { right: centroDaSeta - LARGURA_DA_SETA / 2 }, emCima ? estilos.setaEmbaixo : estilos.setaEmCima]}
        >
          <Path d={emCima ? 'M0 0H18L9 10Z' : 'M0 10H18L9 0Z'} fill={cores.creme} />
        </Svg>
        <Text style={estilos.titulo}>{titulo}</Text>
        {itens.map((item) => (
          <View key={item} style={estilos.item}>
            <View style={estilos.marca} />
            <Text style={estilos.texto}>{item}</Text>
          </View>
        ))}
      </View>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  balao: { position: 'absolute', left: 16, right: 16, borderRadius: 16, paddingVertical: 14, paddingHorizontal: 16, gap: 8, backgroundColor: cores.creme, elevation: 8 },
  seta: { position: 'absolute' },
  setaEmbaixo: { bottom: 1 - ALTURA_DA_SETA },
  setaEmCima: { top: 1 - ALTURA_DA_SETA },
  titulo: { fontFamily: fontes.textoNegrito, fontSize: 10, letterSpacing: 1.5, color: cores.textoSobreCreme },
  item: { flexDirection: 'row', gap: 8 },
  marca: { width: 4, height: 4, marginTop: 7, backgroundColor: cores.textoSobreCreme },
  texto: { flex: 1, fontFamily: fontes.texto, fontSize: 12, lineHeight: 18, color: cores.textoSobreCreme },
});
