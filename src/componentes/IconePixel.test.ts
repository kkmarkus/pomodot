import { caminhoSolido, DESENHOS, type NomeIcone } from './IconePixel';

const ICONES_DA_CAPSULA: NomeIcone[] = ['inicio', 'tarefas', 'estatisticas', 'ajustes', 'mais'];

describe('desenhos dos ícones de pontos', () => {
  it.each(Object.entries(DESENHOS))('%s: todas as linhas têm o mesmo comprimento e só # ou .', (_nome, linhas) => {
    expect(new Set(linhas.map((l) => l.length)).size).toBe(1);
    expect(linhas.every((l) => /^[.#]+$/.test(l))).toBe(true);
  });

  it.each(ICONES_DA_CAPSULA)('%s é uma grade 7x7, como os da cápsula', (nome) => {
    expect(DESENHOS[nome]).toHaveLength(7);
    expect(DESENHOS[nome][0]).toHaveLength(7);
  });

  it('a seta de voltar é uma grade 3x5, sem colunas sobrando', () => {
    expect(DESENHOS.voltar).toHaveLength(5);
    expect(DESENHOS.voltar.map((l) => l.length)).toEqual([3, 3, 3, 3, 3]);
    expect(DESENHOS.voltar.map((l) => l.indexOf('#'))).toEqual([2, 1, 0, 1, 2]);
  });

  it('o play é um triângulo 7x5 de bordas a 45°, com a borda esquerda reta e uma coluna vazia antes', () => {
    const play = DESENHOS.play;
    expect(play).toHaveLength(7);
    expect(play[0]).toHaveLength(5);
    expect(play.map((l) => l.split('#').length - 1)).toEqual([1, 2, 3, 4, 3, 2, 1]);
    expect(new Set(play.map((l) => l.indexOf('#'))).size).toBe(1);
    expect(play[0].indexOf('#')).toBe(1);
  });
});

describe('caminhoSolido (silhueta cheia sem emendas)', () => {
  it('junta os quadrados vizinhos de cada linha num retângulo só', () => {
    expect(caminhoSolido(['.#.', '###'])).toBe('M1 0h1v1h-1zM0 1h3v1h-3z');
    expect(caminhoSolido(['#.#'])).toBe('M0 0h1v1h-1zM2 0h1v1h-1z'); // vãos separam em dois retângulos
    expect(caminhoSolido(['...'])).toBe('');
  });

  it('um retângulo por trecho contínuo, nunca um por quadrado', () => {
    const triangulo = ['.#...', '.##..', '.###.', '.####', '.###.', '.##..', '.#...'];
    expect((caminhoSolido(triangulo).match(/M/g) ?? []).length).toBe(7); // 7 linhas, 1 trecho em cada
  });
});
