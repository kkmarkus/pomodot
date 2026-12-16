// Anel da tela de abertura: uma cabeça acesa corre de ponto em ponto e deixa uma cauda que apaga.
export const PONTOS = 28;
export const CAUDA = 20; // os mesmos 20 pontos acesos do ícone do app
export const BRILHO_APAGADO = 0.16;

// Brilho do ponto `i` quando a cabeça está na posição `h` (0 a PONTOS, andando em volta do anel).
export function brilhoDoPonto(i: number, h: number): number {
  const atras = (((h - i) % PONTOS) + PONTOS) % PONTOS; // quantos pontos a cabeça já passou deste
  return atras < CAUDA ? 1 - (1 - BRILHO_APAGADO) * (atras / CAUDA) : BRILHO_APAGADO;
}
