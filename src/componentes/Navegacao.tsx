import { useMemo, useState } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';

import { cores } from '../tema/cores';
import { IconePixel, type NomeIcone } from './IconePixel';
import { useDestaque } from '../contexto/AjustesContexto';

export interface ItemNavegacao {
  chave: string;
  rotulo: string; // não aparece na tela: é o nome do botão para o leitor de tela
  icone: NomeIcone;
}

interface Props {
  itens: ItemNavegacao[];
  ativo: number; // aba já assentada (para o leitor de tela)
  // Página em fração (0 a n-1), vinda do pager: 0,4 = 40% do caminho entre as duas primeiras.
  // É ela que move a pílula e clareia os ícones, no lado nativo e em sincronia com o dedo.
  posicao: Animated.AnimatedInterpolation<number>;
  aoSelecionar: (indice: number) => void;
  margemInferior?: number; // área segura de baixo
}

// Cápsula de abas: uma pílula de destaque desliza dentro dela até o ícone da aba exibida.
// Não conhece rotas: quem a usa traduz a rota em índice e entrega a posição do pager.
export function Navegacao({ itens, ativo, posicao, aoSelecionar, margemInferior = 0 }: Props) {
  const destaque = useDestaque();
  const [largura, setLargura] = useState(0);
  const celula = largura / itens.length;

  const deslocamento = useMemo(
    () =>
      posicao.interpolate({
        inputRange: [0, itens.length - 1],
        outputRange: [0, celula * (itens.length - 1)],
        extrapolate: 'clamp', // o overscroll das pontas não arrasta a pílula para fora
      }),
    [posicao, itens.length, celula],
  );

  return (
    <View style={[estilos.externo, { paddingBottom: 16 + margemInferior }]}>
      <View style={estilos.capsula} accessibilityRole="tablist">
        <View style={estilos.trilho} onLayout={(e) => setLargura(e.nativeEvent.layout.width)}>
          {celula > 0 && (
            <Animated.View
              pointerEvents="none"
              style={[estilos.pilula, { width: celula, backgroundColor: destaque, transform: [{ translateX: deslocamento }] }]}
            />
          )}
          {itens.map((item, i) => (
            <Pressable
              key={item.chave}
              accessibilityRole="tab"
              accessibilityState={{ selected: i === ativo }}
              accessibilityLabel={item.rotulo}
              onPress={() => aoSelecionar(i)}
              style={estilos.celula}
            >
              <IconeDaAba nome={item.icone} indice={i} posicao={posicao} />
            </Pressable>
          ))}
        </View>
      </View>
    </View>
  );
}

// Dois ícones empilhados: o cinza fica sempre embaixo e o creme sobe por opacidade quando a
// pílula chega. Troca de cor não roda no lado nativo; opacidade roda, por isso o empilhamento.
function IconeDaAba({ nome, indice, posicao }: { nome: NomeIcone; indice: number; posicao: Animated.AnimatedInterpolation<number> }) {
  const opacidade = useMemo(
    () => posicao.interpolate({ inputRange: [indice - 1, indice, indice + 1], outputRange: [0, 1, 0], extrapolate: 'clamp' }),
    [posicao, indice],
  );
  return (
    <View>
      <IconePixel nome={nome} cor={cores.decorativo} />
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: opacidade }]}>
        <IconePixel nome={nome} cor={cores.creme} />
      </Animated.View>
    </View>
  );
}

const estilos = StyleSheet.create({
  externo: { paddingTop: 8, paddingHorizontal: 16, backgroundColor: cores.fundo },
  capsula: {
    height: 64,
    backgroundColor: cores.card,
    borderColor: cores.borda,
    borderWidth: 1,
    borderRadius: 32,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  trilho: { flex: 1, height: 48, flexDirection: 'row' },
  pilula: { position: 'absolute', left: 0, top: 0, height: 48, borderRadius: 24 },
  celula: { flex: 1, height: 48, alignItems: 'center', justifyContent: 'center' }, // célula inteira é alvo de toque
});
