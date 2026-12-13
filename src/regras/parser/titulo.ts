import { sobrepoe, type Trecho } from './trechos';

// Estende o trecho para a esquerda com as palavras de ligação coladas nele ("às" 14h,
// "no" sábado, "a partir de" 20/08). Só o que fica imediatamente antes entra, e nunca
// invade outro trecho. Um prefixo pode ter várias palavras.
export function estenderPrefixos(
  n: string,
  trecho: Trecho,
  prefixos: readonly string[],
  ocupados: readonly Trecho[],
): Trecho {
  let inicio = trecho.inicio;
  for (;;) {
    const antes = n.slice(0, inicio);
    let novo: number | null = null;
    for (const prefixo of prefixos) {
      const m = new RegExp(`(?<![a-z0-9])${prefixo.replace(/ /g, '\\s+')}\\s+$`).exec(antes);
      if (m && !ocupados.some((o) => sobrepoe(o, { inicio: m.index, fim: inicio }))) {
        novo = m.index;
        break;
      }
    }
    if (novo === null) break;
    inicio = novo;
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
