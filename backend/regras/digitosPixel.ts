// Os números do app, desenhados ponto a ponto. Cada dígito é uma grade de 5 colunas × 7 linhas, a
// mesma em que os números foram desenhados (pontos quadrados de 0,082 do tamanho, de 0,1 em 0,1): as grades de 1 a 9 foram
// lidas dos contornos da própria fonte, e o 0 é o "0 limpo" que a pessoa escolheu (a fonte o desenha
// com cantos pesados). Desenhar tudo na grade, e não com o texto da fonte, deixa todos os números com
// a mesma caixa: o texto traz espaço vazio acima e abaixo do desenho, que mudava a altura da linha
// (e fazia a tela "saltar") conforme os dígitos. Funções puras.

export const COLUNAS = 5;
export const LINHAS = 7;

// Linha de cima primeiro.
const DESENHOS: Record<string, string[]> = {
  '0': ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  '1': ['..#..', '.##..', '#.#..', '..#..', '..#..', '..#..', '#####'],
  '2': ['.###.', '#...#', '....#', '..##.', '.#...', '#....', '#####'],
  '3': ['#####', '....#', '...#.', '..##.', '....#', '#...#', '.###.'],
  '4': ['...#.', '..##.', '.#.#.', '#..#.', '#####', '...#.', '...#.'],
  '5': ['#####', '#....', '#.##.', '##..#', '....#', '#...#', '.###.'],
  '6': ['..##.', '.#...', '#....', '#.##.', '##..#', '#...#', '.###.'],
  '7': ['#####', '....#', '...#.', '...#.', '..#..', '.#...', '.#...'],
  '8': ['.###.', '#...#', '#...#', '.###.', '#...#', '#...#', '.###.'],
  '9': ['.###.', '#...#', '#..##', '.##.#', '....#', '...#.', '.##..'],
};

export type Ponto = [coluna: number, linha: number]; // a linha 0 é a de baixo

export const temDesenho = (c: string): boolean => c in DESENHOS;

// Os pontos acesos do dígito; vazio se o caractere não é um dígito.
export const pontosDoDigito = (c: string): Ponto[] =>
  (DESENHOS[c] ?? []).flatMap((linha, i) =>
    [...linha].flatMap((p, coluna): Ponto[] => (p === '#' ? [[coluna, LINHAS - 1 - i]] : [])),
  );
