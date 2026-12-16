// Minúsculo e sem acento, caractere por caractere, para a posição de cada letra
// continuar a mesma do texto original. É isso que permite devolver `marcas` (trechos
// reconhecidos) e montar o título cortando o texto original, sem `replace`.
// Pressupõe texto em NFC (interpretar() garante); normalizar() não muda o tamanho.
export function normalizar(texto: string): string {
  let saida = '';
  for (let i = 0; i < texto.length; i++) {
    const base = (texto[i].normalize('NFD')[0] ?? texto[i]).toLowerCase();
    saida += base.length === 1 ? base : texto[i];
  }
  return saida;
}

// Uma tarefa por linha (decisão do plano: nada de adivinhar onde uma frase termina).
// `inicio` é onde a linha (já sem espaços nas bordas) começa no texto recebido, para
// a tela poder levar as marcas de volta ao campo de texto.
export function separarLinhas(texto: string): { linha: string; inicio: number }[] {
  const linhas: { linha: string; inicio: number }[] = [];
  for (const m of texto.matchAll(/[^\r\n]+/g)) {
    const linha = m[0].trim();
    if (linha) linhas.push({ linha, inicio: m.index + m[0].indexOf(linha) });
  }
  return linhas;
}
