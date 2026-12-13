export interface Trecho {
  inicio: number; // inclusivo
  fim: number; // exclusivo
}

export interface Achado {
  m: RegExpExecArray;
  trecho: Trecho;
}

export const sobrepoe = (a: Trecho, b: Trecho) => a.inicio < b.fim && b.inicio < a.fim;

// Procura o primeiro casamento que não pisa em um trecho já reconhecido por
// outra etapa (ex.: o "15" de "todo dia 15" já é da recorrência, não da hora).
export function buscar(
  texto: string,
  padrao: RegExp,
  ocupados: readonly Trecho[],
  aceitar: (m: RegExpExecArray) => boolean = () => true,
): Achado | null {
  const re = new RegExp(padrao.source, 'g');
  for (let m = re.exec(texto); m; m = re.exec(texto)) {
    const trecho = { inicio: m.index, fim: m.index + m[0].length };
    if (!ocupados.some((o) => sobrepoe(o, trecho)) && aceitar(m)) return { m, trecho };
    re.lastIndex = m.index + 1; // recomeça logo após o início, para não perder casamentos sobrepostos
  }
  return null;
}
