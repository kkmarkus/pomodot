import { StyleSheet, View } from 'react-native';

// Ícones 7x7 em pontos, o mesmo desenho dos widgets de matriz da demo.
export type NomeIcone = 'inicio' | 'tarefas' | 'estatisticas' | 'ajustes';

const DESENHOS: Record<NomeIcone, string[]> = {
  inicio: ['..###..', '.#...#.', '#.....#', '#..#..#', '#.....#', '.#...#.', '..###..'],
  tarefas: ['.......', '......#', '.....#.', '#...#..', '.#.#...', '..#....', '.......'],
  estatisticas: ['...#...', '...#...', '...#.#.', '.#.#.#.', '.#.#.#.', '.#.#.#.', '.#.#.#.'],
  ajustes: ['....#..', '#######', '....#..', '.......', '..#....', '#######', '..#....'],
};

const PONTO = 3;
const VAO = 1;

export function IconePixel({ nome, cor }: { nome: NomeIcone; cor: string }) {
  return (
    // Decorativo: quem usa o ícone já dá o rótulo de acessibilidade ao botão.
    <View style={estilos.grade} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {DESENHOS[nome].map((linha, i) => (
        <View key={i} style={estilos.linha}>
          {linha.split('').map((c, j) => (
            <View key={j} style={[estilos.ponto, c === '#' && { backgroundColor: cor }]} />
          ))}
        </View>
      ))}
    </View>
  );
}

const estilos = StyleSheet.create({
  grade: { gap: VAO },
  linha: { flexDirection: 'row', gap: VAO },
  ponto: { width: PONTO, height: PONTO, borderRadius: PONTO / 2 },
});
