import { useMemo, useState } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';

import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { cores } from '../tema/cores';
import { IconePixel, type NomeIcone } from './IconePixel';
import { useDestaque } from '../contexto/AjustesContexto';

// A cápsula flutua sobre as telas, sem faixa atrás: o conteúdo rola por baixo dela. Quem tem
// conteúdo rolável ou botões na parte de baixo soma `useReservaDaNavegacao()` ao seu espaço.
// A célula tem 44 dp, o mínimo de área de toque.
const ALTURA_DA_CELULA = 44;
const PONTO_DO_ICONE = 4; // ícone 5x5 de 24 dp
const FOLGA_EM_CIMA = 8;
const FOLGA_EMBAIXO = 10;
// Faixa de degradê acima da cápsula: o conteúdo some aos poucos em vez de bater nela.
const ALTURA_DO_DEGRADE = 32;
const ALTURA_DA_CAPSULA = ALTURA_DA_CELULA + 8; // 44 + folga de 3 + borda de 1 de cada lado
export const ALTURA_DA_NAVEGACAO = FOLGA_EM_CIMA + ALTURA_DA_CAPSULA + FOLGA_EMBAIXO;

// Espaço que a cápsula ocupa na parte de baixo da tela, já com a área segura.
export function useReservaDaNavegacao(): number {
  return ALTURA_DA_NAVEGACAO + useSafeAreaInsets().bottom;
}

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
    <View pointerEvents="box-none" style={estilos.externo}>
      {/* Fora do contêiner com margens, para o degradê cobrir a largura toda e também a parte de baixo. */}
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Svg width="100%" height="100%">
          <Defs>
            <LinearGradient id="esmaecer" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={cores.fundo} stopOpacity={0} />
              <Stop offset="0.45" stopColor={cores.fundo} stopOpacity={0.8} />
              <Stop offset="1" stopColor={cores.fundo} stopOpacity={0.92} />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill="url(#esmaecer)" />
        </Svg>
      </View>
      <View
        pointerEvents="box-none"
        style={[estilos.margens, { paddingBottom: FOLGA_EMBAIXO + margemInferior }]}
      >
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
      <IconePixel nome={nome} cor={cores.decorativo} ponto={PONTO_DO_ICONE} />
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: opacidade }]}>
        <IconePixel nome={nome} cor={cores.creme} ponto={PONTO_DO_ICONE} />
      </Animated.View>
    </View>
  );
}

const estilos = StyleSheet.create({
  // Por cima das telas, só com o degradê atrás; `box-none` deixa os toques das margens passarem para elas.
  externo: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  margens: { paddingTop: FOLGA_EM_CIMA + ALTURA_DO_DEGRADE, paddingHorizontal: 16 },
  capsula: {
    height: ALTURA_DA_CAPSULA,
    backgroundColor: cores.card,
    borderColor: cores.borda,
    borderWidth: 1,
    borderRadius: ALTURA_DA_CAPSULA / 2,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 3,
  },
  trilho: { flex: 1, height: ALTURA_DA_CELULA, flexDirection: 'row' },
  pilula: { position: 'absolute', left: 0, top: 0, height: ALTURA_DA_CELULA, borderRadius: ALTURA_DA_CELULA / 2 },
  celula: { flex: 1, height: ALTURA_DA_CELULA, alignItems: 'center', justifyContent: 'center' }, // célula inteira é alvo de toque
});
