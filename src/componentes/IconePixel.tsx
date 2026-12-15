import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

// Ícones em pontos, todos em até 5x5 (o visto de Tarefas tem 4 linhas, para ficar no centro): os da navegação (ponto 4) e os de ação (ponto 3).
export type NomeIcone = 'inicio' | 'tarefas' | 'estatisticas' | 'ajustes' | 'confirmar' | 'play' | 'mais' | 'menos' | 'fechar' | 'anterior' | 'proximo';

export const DESENHOS: Record<NomeIcone, string[]> = {
  inicio: ['.###.', '#...#', '#.#.#', '#...#', '.###.'],
  tarefas: ['....#', '...#.', '#.#..', '.#...'], // 4 linhas: com a 5ª vazia o visto ficava abaixo do centro
  estatisticas: ['..#..', '..#..', '..#.#', '#.#.#', '#.#.#'],
  // Ajustes: uma roda. Outras ideias que ficaram de fora: engrenagem ['.#.#.', '#####', '##.##', '#####', '.#.#.']
  // e controles com vão ['##.##', '.....', '#.###', '.....', '###.#'].
  ajustes: ['#.#.#', '.###.', '##.##', '.###.', '#.#.#'],
  // O visto grande do botão de confirmar do relógio, em 7x7 e com ponto 5.
  confirmar: ['.......', '......#', '.....#.', '#...#..', '.#.#...', '..#....', '.......'],
  // Triângulo de bordas a 45° (1-2-3-2-1), desenhado cheio (ver ICONES_SOLIDOS). A coluna vazia à
  // esquerda põe o centro do triângulo, e não o da caixa, no meio do botão.
  play: ['.#..', '.##.', '.###', '.##.', '.#..'],
  mais: ['..#..', '..#..', '#####', '..#..', '..#..'],
  menos: ['.....', '.....', '#####', '.....', '.....'],
  anterior: ['..#', '.#.', '#..', '.#.', '..#'],
  proximo: ['#..', '.#.', '..#', '.#.', '#..'],
  fechar: ['#...#', '.#.#.', '..#..', '.#.#.', '#...#'],
};

// Ícones de silhueta cheia (quadrados sem espaço), em vez de pontos redondos.
const ICONES_SOLIDOS: ReadonlySet<NomeIcone> = new Set(['play']);

// `ponto` e `vao` em dp: o padrão (3 e 1) é o tamanho dos ícones da cápsula; ícones menores, como o
// play da lista, usam pontos menores com o mesmo desenho.
export function IconePixel({ nome, cor, ponto = 3, vao = 1 }: { nome: NomeIcone; cor: string; ponto?: number; vao?: number }) {
  return <GradeDePontos desenho={DESENHOS[nome]} cor={cor} ponto={ponto} vao={vao} solido={ICONES_SOLIDOS.has(nome)} />;
}

// Silhueta cheia como UM caminho: cada trecho contínuo de '#' vira um retângulo. Quadrados lado a
// lado, cada um uma View, deixam fios claros nas emendas quando a densidade da tela não cai em
// pixels inteiros; num caminho só não existe emenda.
export function caminhoSolido(desenho: string[]): string {
  return desenho
    .flatMap((linha, y) => [...linha.matchAll(/#+/g)].map((m) => `M${m.index} ${y}h${m[0].length}v1h-${m[0].length}z`))
    .join('');
}

// Desenha qualquer grade de '#' e '.'. `solido` troca os pontos redondos por uma silhueta cheia.
function GradeDePontos({ desenho, cor, ponto, vao, solido = false }: { desenho: string[]; cor: string; ponto: number; vao: number; solido?: boolean }) {
  const estilos = useMemo(() => criarEstilos(ponto, vao), [ponto, vao]);
  const caminho = useMemo(() => (solido ? caminhoSolido(desenho) : ''), [desenho, solido]);

  if (solido) {
    return (
      <Svg
        width={desenho[0].length * ponto}
        height={desenho.length * ponto}
        viewBox={`0 0 ${desenho[0].length} ${desenho.length}`}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <Path d={caminho} fill={cor} />
      </Svg>
    );
  }

  return (
    // Decorativo: quem usa o ícone já dá o rótulo de acessibilidade ao botão.
    <View style={estilos.grade} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {desenho.map((linha, i) => (
        <View key={i} style={estilos.linha}>
          {linha.split('').map((c, j) => (
            <View key={j} style={[estilos.ponto, c === '#' && { backgroundColor: cor }]} />
          ))}
        </View>
      ))}
    </View>
  );
}

const criarEstilos = (ponto: number, vao: number) =>
  StyleSheet.create({
    grade: { gap: vao },
    linha: { flexDirection: 'row', gap: vao },
    ponto: { width: ponto, height: ponto, borderRadius: ponto / 2 },
  });
