import { normalizar, separarLinhas } from '../../../regras/parser/normalizacao';

describe('normalizar', () => {
  it('tira acento e caixa sem mudar o tamanho do texto', () => {
    const texto = 'Reunião às 14h — ÇÃÕ ñ próxima terça-feira 😀';
    const n = normalizar(texto);
    expect(n.length).toBe(texto.length);
    expect(n).toBe('reuniao as 14h — cao n proxima terca-feira 😀');
  });
});

describe('separarLinhas', () => {
  it('uma tarefa por linha, ignorando linhas em branco e espaços nas bordas', () => {
    expect(separarLinhas('  a  \n\n b \r\n c').map((l) => l.linha)).toEqual(['a', 'b', 'c']);
    expect(separarLinhas('   \n ')).toEqual([]);
  });

  it('informa onde cada linha começa no texto original', () => {
    const texto = '  a  \n\n b \r\n c';
    expect(separarLinhas(texto).map((l) => texto.slice(l.inicio, l.inicio + l.linha.length))).toEqual(['a', 'b', 'c']);
  });
});
