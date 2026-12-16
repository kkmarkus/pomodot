// Tudo aqui é para texto já normalizado (minúsculo, sem acento): ver normalizacao.ts.

// Limites de palavra. \b não serve: ele trata letras acentuadas como fronteira.
export const INI = '(?<![a-z0-9])';
export const FIM = '(?![a-z0-9])';

export const DIAS_SEMANA: Record<string, number> = {
  domingo: 0, segunda: 1, terca: 2, quarta: 3, quinta: 4, sexta: 5, sabado: 6,
};
export const PADRAO_DIA = Object.keys(DIAS_SEMANA).join('|');

export const MESES: Record<string, number> = {
  janeiro: 1, fevereiro: 2, marco: 3, abril: 4, maio: 5, junho: 6,
  julho: 7, agosto: 8, setembro: 9, outubro: 10, novembro: 11, dezembro: 12,
};
export const PADRAO_MES = Object.keys(MESES).join('|');

const NUMEROS: Record<string, number> = {
  um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10,
};
export const PADRAO_QUANTIDADE = `\\d{1,3}|${Object.keys(NUMEROS).join('|')}`;
export const paraQuantidade = (texto: string): number => NUMEROS[texto] ?? Number(texto);

// Palavras que, coladas ANTES de um trecho reconhecido, fazem parte dele
// ("às" 14h, "no" sábado) e saem do título junto. Só vale para a palavra
// imediatamente vizinha: "ir em casa amanhã" mantém o "em".
export const PREFIXOS_DATA = ['dia', 'no', 'na', 'em', 'para', 'pra', 'ate', 'nesta', 'neste', 'esta', 'este', 'a partir de'] as const;
export const PREFIXOS_HORA = ['as'] as const;
