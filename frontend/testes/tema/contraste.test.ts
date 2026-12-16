import { luminancia, razaoDeContraste } from '../../tema/contraste';
import { cores } from '../../tema/cores';
import { paletas } from '../../tema/paletas';

// 4.5:1 é o mínimo da WCAG AA para texto pequeno
const MINIMO_TEXTO = 4.5;
// 3:1 é o mínimo para o que não é texto: ícones, pontos do dial e marcas de progresso
const MINIMO_GRAFICO = 3;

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

describe('elementos sem texto (ícones e marcas)', () => {
  it.each(paletas.map((p) => [p.nome, p.destaque]))('o destaque %s se vê no fundo preto (dial, pontos, mapa)', (_nome, destaque) => {
    expect(razaoDeContraste(destaque, cores.fundo)).toBeGreaterThanOrEqual(MINIMO_GRAFICO);
  });

  it.each([
    ['decorativo no fundo', cores.decorativo, cores.fundo],
    ['decorativo no card (ícones inativos da navegação)', cores.decorativo, cores.card],
    ['creme no card', cores.creme, cores.card],
    ['atividade1 no card', cores.atividade1, cores.card],
    ['atividade2 no card', cores.atividade2, cores.card],
    ['atividade3 no card', cores.atividade3, cores.card],
    ['atividade4 no card', cores.atividade4, cores.card],
    ['atividade5 no card', cores.atividade5, cores.card],
  ])('%s passa no mínimo', (_caso, cor, fundo) => {
    expect(razaoDeContraste(cor, fundo)).toBeGreaterThanOrEqual(MINIMO_GRAFICO);
  });
});
