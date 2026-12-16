import { BRILHO_APAGADO, brilhoDoPonto, CAUDA, PONTOS } from '../../regras/abertura';

describe('brilhoDoPonto', () => {
  it('o ponto da cabeça brilha por inteiro', () => {
    expect(brilhoDoPonto(5, 5)).toBe(1);
  });

  it('a cauda apaga aos poucos, ponto a ponto', () => {
    const brilhos = Array.from({ length: CAUDA }, (_, k) => brilhoDoPonto(5 - k, 5));
    for (let k = 1; k < brilhos.length; k++) expect(brilhos[k]).toBeLessThan(brilhos[k - 1]);
    expect(brilhos[CAUDA - 1]).toBeGreaterThan(BRILHO_APAGADO);
  });

  it('os pontos à frente da cabeça (fora da cauda) ficam apagados', () => {
    expect(brilhoDoPonto(6, 5)).toBe(BRILHO_APAGADO);
    expect(brilhoDoPonto(5 + (PONTOS - CAUDA), 5)).toBe(BRILHO_APAGADO);
  });

  it('em qualquer posição da cabeça há exatamente CAUDA pontos acesos', () => {
    for (const h of [0, 3, 10.5, 27, 27.9]) {
      const acesos = Array.from({ length: PONTOS }, (_, i) => brilhoDoPonto(i, h)).filter((b) => b > BRILHO_APAGADO);
      expect(acesos).toHaveLength(CAUDA);
    }
  });

  it('dá a volta: h e h + PONTOS são a mesma posição', () => {
    for (let i = 0; i < PONTOS; i++) expect(brilhoDoPonto(i, 4)).toBeCloseTo(brilhoDoPonto(i, 4 + PONTOS), 10);
  });
});
