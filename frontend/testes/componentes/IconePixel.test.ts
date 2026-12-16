import { caminhoSolido, DESENHOS, type NomeIcone } from '../../componentes/IconePixel';

const ICONES_DA_CAPSULA: NomeIcone[] = ['inicio', 'tarefas', 'estatisticas', 'ajustes'];

describe('desenhos dos ícones de pontos', () => {
  it.each(Object.entries(DESENHOS))('%s: todas as linhas têm o mesmo comprimento e só # ou .', (_nome, linhas) => {
    expect(new Set(linhas.map((l) => l.length)).size).toBe(1);
    expect(linhas.every((l) => /^[.#]+$/.test(l))).toBe(true);
  });

  it.each(ICONES_DA_CAPSULA)('%s cabe numa grade de até 5x5, com 5 colunas, como os da navegação', (nome) => {
    expect(DESENHOS[nome].length).toBeGreaterThanOrEqual(4);
    expect(DESENHOS[nome].length).toBeLessThanOrEqual(5);
    expect(DESENHOS[nome][0]).toHaveLength(5);
  });

  it.each((Object.keys(DESENHOS) as NomeIcone[]).filter((n) => !ICONES_DA_CAPSULA.includes(n) && n !== 'confirmar'))(
    '%s é um ícone de ação: 5 linhas e até 5 colunas',
    (nome) => {
      expect(DESENHOS[nome]).toHaveLength(5);
      expect(DESENHOS[nome][0].length).toBeLessThanOrEqual(5);
    },
  );

  it('o visto do botão de confirmar mantém a grade 7x7 de antes', () => {
    expect(DESENHOS.confirmar).toHaveLength(7);
    expect(DESENHOS.confirmar[0]).toHaveLength(7);
  });

  it('o play é um triângulo de bordas a 45°, com a borda esquerda reta e uma coluna vazia antes', () => {
    const play = DESENHOS.play;
    expect(play.map((l) => l.split('#').length - 1)).toEqual([1, 2, 3, 2, 1]);
    expect(new Set(play.map((l) => l.indexOf('#')))).toEqual(new Set([1]));
  });
});

describe('caminhoSolido (silhueta cheia sem emendas)', () => {
  it('junta os quadrados vizinhos de cada linha num retângulo só', () => {
    expect(caminhoSolido(['.#.', '###'])).toBe('M1 0h1v1h-1zM0 1h3v1h-3z');
    expect(caminhoSolido(['#.#'])).toBe('M0 0h1v1h-1zM2 0h1v1h-1z'); // vãos separam em dois retângulos
    expect(caminhoSolido(['...'])).toBe('');
  });

  it('um retângulo por trecho contínuo, nunca um por quadrado', () => {
    const triangulo = ['.#..', '.##.', '.###', '.##.', '.#..'];
    expect((caminhoSolido(triangulo).match(/M/g) ?? []).length).toBe(5); // 5 linhas, 1 trecho em cada
  });
});
