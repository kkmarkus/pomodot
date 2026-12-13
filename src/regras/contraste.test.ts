import { luminancia, razaoDeContraste } from './contraste';
import { cores } from '../tema/cores';
import { paletas } from '../tema/paletas';

// 4.5:1 é o mínimo da WCAG AA para texto pequeno
const MINIMO_TEXTO = 4.5;

describe('razaoDeContraste', () => {
  it('dá 21 entre preto e branco, o máximo possível', () => {
    expect(razaoDeContraste('#000000', '#FFFFFF')).toBeCloseTo(21, 5);
  });

  it('não depende da ordem das cores', () => {
    expect(razaoDeContraste('#506385', '#F1F0E1')).toBeCloseTo(razaoDeContraste('#F1F0E1', '#506385'), 10);
  });

  it('recusa cor mal escrita em vez de devolver um número sem sentido', () => {
    expect(() => luminancia('#12345')).toThrow('Cor inválida');
  });
});

describe('paletas de destaque', () => {
  it.each(paletas.map((p) => [p.nome, p.destaque]))('%s mantém o texto creme legível', (_nome, destaque) => {
    expect(razaoDeContraste(cores.creme, destaque)).toBeGreaterThanOrEqual(MINIMO_TEXTO);
  });
});

describe('cores de texto', () => {
  it.each([
    ['textoSecundario no fundo', cores.textoSecundario, cores.fundo],
    ['textoSecundario no card', cores.textoSecundario, cores.card],
    ['creme no card', cores.creme, cores.card],
    ['texto sobre o creme', cores.textoSobreCreme, cores.creme],
  ])('%s passa no mínimo', (_caso, texto, fundo) => {
    expect(razaoDeContraste(texto, fundo)).toBeGreaterThanOrEqual(MINIMO_TEXTO);
  });

  it('a cor decorativa reprova como texto, por isso fica só para ícones', () => {
    expect(razaoDeContraste(cores.decorativo, cores.fundo)).toBeLessThan(MINIMO_TEXTO);
  });
});
