import { sobrepoe, type Trecho } from './trechos';

// Estende o trecho para a esquerda com as palavras de ligação coladas nele ("às" 14h,
// "no" sábado). Só a palavra imediatamente vizinha entra, e nunca invade outro trecho.
export function estenderPrefixos(
  n: string,
  trecho: Trecho,
  prefixos: readonly string[],
  ocupados: readonly Trecho[],
): Trecho {
  let inicio = trecho.inicio;
  for (;;) {
    const m = /(?<![a-z0-9])([a-z]+)\s+$/.exec(n.slice(0, inicio));
    if (!m || !prefixos.includes(m[1])) break;
    const palavra = { inicio: m.index, fim: inicio };
    if (ocupados.some((o) => sobrepoe(o, palavra))) break;
    inicio = m.index;
  }
  return { inicio, fim: trecho.fim };
}

// Corta o texto ORIGINAL (com acento e maiúscula) nas posições reconhecidas.
export function montarTitulo(linha: string, removidos: readonly Trecho[]): string {
  const ordenados = [...removidos].sort((a, b) => a.inicio - b.inicio);
  let titulo = '';
  let cursor = 0;
  for (const t of ordenados) {
    if (t.inicio > cursor) titulo += linha.slice(cursor, t.inicio) + ' ';
    cursor = Math.max(cursor, t.fim);
  }
  titulo += linha.slice(cursor);
  return titulo
    .replace(/\s{2,}/g, ' ')
    .replace(/^[,;:.\-–—\s]+|[,;:.\-–—\s]+$/g, '')
    .trim();
}
