import { normalizar, separarLinhas } from './normalizacao';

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
    expect(separarLinhas('  a  \n\n b \r\n c')).toEqual(['a', 'b', 'c']);
    expect(separarLinhas('   \n ')).toEqual([]);
  });
});
