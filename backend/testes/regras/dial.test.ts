import {
  caminhoDosPontos, gradeDoDial, limitarFracao, montarDial, pontoAceso, posicaoDoTraco,
  quantidadeDeTracos, tracosAcesos,
} from '../../regras/dial';

// Valores esperados calculados à parte (em Python), não pelo mesmo algoritmo do código.
const TOTAL_DE_PONTOS = 489;
const PONTOS_NA_METADE_DIREITA = 245; // dx > 0, mais o eixo de cima e o centro
const PONTOS_NO_PRIMEIRO_QUARTO = 123; // dx > 0 e dy < 0, mais o eixo de cima e o centro

describe('gradeDoDial', () => {
  const grade = gradeDoDial();

  it('é um círculo de pontos de raio 12,5 numa grade 25x25', () => {
    expect(grade).toHaveLength(TOTAL_DE_PONTOS);
    expect(grade.some((p) => p.dx === 0 && p.dy === 0)).toBe(true);
    expect(grade.some((p) => p.dx === 12 && p.dy === 0)).toBe(true);
    expect(grade.some((p) => p.dx === 9 && p.dy === 9)).toBe(false); // 81+81 > 156,25: fora do círculo
    expect(grade.some((p) => p.dx === 8 && p.dy === 9)).toBe(true);
  });

  it('é simétrica nos quatro lados', () => {
    const chaves = new Set(grade.map((p) => `${p.dx},${p.dy}`));
    for (const p of grade) {
      expect(chaves.has(`${-p.dx},${p.dy}`)).toBe(true);
      expect(chaves.has(`${p.dx},${-p.dy}`)).toBe(true);
    }
  });
});

describe('pontoAceso: o arco aceso vai do topo, no sentido horário, e recua pelo lado esquerdo', () => {
  const acesos = (fracao: number) => gradeDoDial().filter((p) => pontoAceso(p, fracao));

  it('fração 0: tudo apagado (inclusive o centro); fração 1: tudo aceso', () => {
    expect(acesos(0)).toHaveLength(0);
    expect(acesos(1)).toHaveLength(TOTAL_DE_PONTOS);
  });

  it('fração 0,5: acende a metade da direita, o topo e o centro; apaga a de baixo e a da esquerda', () => {
    const a = acesos(0.5);
    expect(a).toHaveLength(PONTOS_NA_METADE_DIREITA);
    expect(a.every((p) => p.dx > 0 || (p.dx === 0 && p.dy <= 0))).toBe(true);
  });

  it('fração 0,25: só o primeiro quarto (cima-direita); o eixo da direita já está fora', () => {
    const a = acesos(0.25);
    expect(a).toHaveLength(PONTOS_NO_PRIMEIRO_QUARTO);
    expect(a.some((p) => p.dx > 0 && p.dy === 0)).toBe(false);
  });

  it('fração fora de 0 a 1 é limitada', () => {
    expect(limitarFracao(-3)).toBe(0);
    expect(limitarFracao(2)).toBe(1);
    expect(limitarFracao(Number.NaN)).toBe(0);
    expect(acesos(-1)).toHaveLength(0);
    expect(acesos(5)).toHaveLength(TOTAL_DE_PONTOS);
  });
});

describe('traços de minutos', () => {
  it.each([
    [300, 5], // pausa de 5 min
    [1500, 25],
    [1800, 30], // 30 min ainda é 1 por minuto
    [1860, 16], // 31 min: 1 a cada 2 min, arredondado para cima
    [3600, 30],
    [5400, 45],
    [90, 2],
  ])('%i s -> %i traços', (segundos, esperado) => expect(quantidadeDeTracos(segundos)).toBe(esperado));

  it('nunca devolve menos de 1 traço', () => {
    expect(quantidadeDeTracos(0)).toBe(1);
    expect(quantidadeDeTracos(-10)).toBe(1);
  });

  it.each([
    [0, 25, 0],
    [1, 25, 25],
    [0.5, 25, 13], // 12,5 arredonda para cima
    [0.01, 25, 1], // sobrou um pouco de tempo: o último traço ainda está aceso
    [0.999, 25, 25],
  ])('fração %f de %i traços -> %i acesos', (fracao, total, esperado) => {
    expect(tracosAcesos(fracao, total)).toBe(esperado);
  });

  it('posicaoDoTraco: o 1º fica no topo e os seguintes giram no sentido horário', () => {
    const topo = posicaoDoTraco(0, 25, 330);
    expect(topo).toEqual({ x1: 165, y1: 2, x2: 165, y2: expect.closeTo(11.9, 5) });
    const direita = posicaoDoTraco(1, 4, 330); // 1/4 de volta
    expect(direita.x1).toBeCloseTo(328, 5);
    expect(direita.y1).toBeCloseTo(165, 5);
    expect(direita.x2).toBeCloseTo(318.1, 5);
    expect(direita.y2).toBeCloseTo(165, 5);
  });
});

describe('caminhoDosPontos', () => {
  it('desenha cada ponto como dois arcos, sem uma view por ponto', () => {
    expect(caminhoDosPontos([{ x: 10, y: 10 }], 2)).toBe('M8 10a2 2 0 1 0 4 0a2 2 0 1 0 -4 0');
    expect(caminhoDosPontos([], 2)).toBe('');
  });
});

describe('montarDial', () => {
  const contar = (caminho: string, letra: string) => (caminho.match(new RegExp(letra, 'g')) ?? []).length;

  it('divide pontos e traços entre acesos e apagados sem perder nenhum', () => {
    const d = montarDial({ tamanho: 330, fracao: 0.5, duracaoSeg: 1500 });
    expect(contar(d.pontosAcesos, 'M')).toBe(PONTOS_NA_METADE_DIREITA);
    expect(contar(d.pontosApagados, 'M')).toBe(TOTAL_DE_PONTOS - PONTOS_NA_METADE_DIREITA);
    expect(contar(d.tracosAcesos, 'M')).toBe(13);
    expect(contar(d.tracosApagados, 'M')).toBe(12);
  });

  it('com o tempo todo restante, nada fica apagado', () => {
    const d = montarDial({ tamanho: 330, fracao: 1, duracaoSeg: 1500 });
    expect(d.pontosApagados).toBe('');
    expect(d.tracosApagados).toBe('');
  });

  it('o anel fica em 41,5% do tamanho e o ponto em 1/4 da célula (tamanho/33)', () => {
    const d = montarDial({ tamanho: 330, fracao: 1, duracaoSeg: 1500 });
    expect(d.raioDoAnel).toBeCloseTo(136.95, 5);
    expect(d.raioDoPonto).toBeCloseTo(2.5, 5);
  });
});
