import { COLUNAS, LINHAS, pontosDoDigito, temDesenho } from '../../regras/digitosPixel';

const DIGITOS = '0123456789';

it('todo dígito cabe na grade de 5 por 7', () => {
  for (const c of DIGITOS) {
    const pontos = pontosDoDigito(c);
    expect(pontos.length).toBeGreaterThan(0);
    for (const [coluna, linha] of pontos) {
      expect(coluna).toBeGreaterThanOrEqual(0);
      expect(coluna).toBeLessThan(COLUNAS);
      expect(linha).toBeGreaterThanOrEqual(0);
      expect(linha).toBeLessThan(LINHAS);
    }
    expect(new Set(pontos.map(String)).size).toBe(pontos.length); // sem ponto repetido
  }
});

it('a quantidade de pontos de cada dígito bate com a da fonte Doto (contornos lidos do arquivo da fonte)', () => {
  // O 0 é o "0 limpo" escolhido, de 16 pontos; os outros vêm da fonte.
  const esperado = { '0': 16, '1': 13, '2': 15, '3': 15, '4': 14, '5': 18, '6': 15, '7': 11, '8': 17, '9': 15 };
  for (const [c, n] of Object.entries(esperado)) expect(pontosDoDigito(c)).toHaveLength(n);
});

it('a base do 1 e o pé do 0 estão na linha de baixo, onde a linha de base do texto passa', () => {
  expect(pontosDoDigito('1').filter(([, linha]) => linha === 0)).toHaveLength(5);
  expect(pontosDoDigito('0').some(([, linha]) => linha === 0)).toBe(true);
});

it('só dígitos têm desenho; o resto é tratado à parte', () => {
  expect([...DIGITOS].every(temDesenho)).toBe(true);
  expect([':', ',', 'H', ''].some(temDesenho)).toBe(false);
  expect(pontosDoDigito('x')).toEqual([]);
});
