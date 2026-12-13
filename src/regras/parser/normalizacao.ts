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
export function separarLinhas(texto: string): string[] {
  return texto
    .split(/\r\n|\r|\n/)
    .map((linha) => linha.trim())
    .filter((linha) => linha.length > 0);
}
