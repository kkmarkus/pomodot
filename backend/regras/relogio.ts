// Geometria do relógio de anéis: um quarto de círculo com centro no canto inferior direito.
// Ângulos em graus: 0 = para a esquerda, 90 = para cima. O marcador fica parado em 45° e os
// números giram por baixo dele. Funções puras.
export type Anel = 'hora' | 'minuto';

export const ANGULO_DO_MARCADOR = 45;
export const ANEIS = {
  hora: { total: 24, passo: 12 },
  minuto: { total: 60, passo: 10 },
} as const;
// Diâmetro da casa de um número (o destaque do escolhido), em dp.
export const CASA_DO_NUMERO = 40;
// Frações do lado do quadrado: linhas dos anéis, números e botão do canto.
export const RAIOS = { linhaHora: 0.97, numeroHora: 0.83, linhaMinuto: 0.69, numeroMinuto: 0.55, linhaDeDentro: 0.41, botao: 0.27 };

export const valorCircular = (v: number, total: number): number => ((Math.round(v) % total) + total) % total;

export const anguloDoPonto = (x: number, y: number, lado: number): number =>
  (Math.atan2(lado - y, lado - x) * 180) / Math.PI;

export function pontoNoAnel(angulo: number, raio: number, lado: number) {
  const rad = (angulo * Math.PI) / 180;
  return { x: lado - raio * Math.cos(rad), y: lado - raio * Math.sin(rad) };
}

// Qual anel está sob o dedo; null no botão e fora do desenho.
export function anelDoToque(x: number, y: number, lado: number): Anel | null {
  const r = Math.hypot(lado - x, lado - y) / lado;
  if (r > 1.05 || r <= RAIOS.botao) return null;
  return r > RAIOS.linhaMinuto ? 'hora' : 'minuto';
}

// Quantos valores o anel andou: o número acompanha o dedo, então o valor anda ao contrário.
export function deslocamento(anguloInicial: number, angulo: number, passo: number): number {
  const delta = ((((angulo - anguloInicial + 180) % 360) + 360) % 360) - 180;
  return -delta / passo;
}

// Números visíveis quando o valor sob o marcador é `posicao` (quebrada durante o arraste).
export function numerosVisiveis(posicao: number, anel: Anel) {
  const { total, passo } = ANEIS[anel];
  const alcance = Math.ceil(ANGULO_DO_MARCADOR / passo);
  const centro = Math.round(posicao);
  return Array.from({ length: alcance * 2 + 1 }, (_, i) => centro - alcance + i)
    .map((v) => ({ valor: valorCircular(v, total), angulo: ANGULO_DO_MARCADOR + (v - posicao) * passo }))
    .filter((n) => n.angulo >= 3 && n.angulo <= 87);
}

// ---- impulso: o anel continua girando depois que o dedo solta ----

export const DURACAO_DO_IMPULSO_MS = 900;
const ALCANCE_MS = 300; // quanto a velocidade do dedo "rende" em distância
const VELOCIDADE_MINIMA = 0.004; // valores por ms; abaixo disso é só soltar

// Velocidade do anel (valores por ms) a partir da velocidade do dedo (px por ms) no ponto (x, y).
export const velocidadeDoAnel = (x: number, y: number, vx: number, vy: number, lado: number, passo: number): number =>
  deslocamento(anguloDoPonto(x, y, lado), anguloDoPonto(x + vx, y + vy, lado), passo);

// Onde o anel para: sempre num número inteiro, e no máximo uma volta adiante.
export function destinoDoImpulso(posicao: number, velocidade: number, total: number): number {
  if (Math.abs(velocidade) < VELOCIDADE_MINIMA) return Math.round(posicao);
  const distancia = Math.max(-total, Math.min(total, velocidade * ALCANCE_MS));
  return Math.round(posicao + distancia);
}

// Começa rápido e vai freando; `t` vai de 0 a 1.
export const posicaoNoImpulso = (de: number, para: number, t: number): number =>
  de + (para - de) * (1 - (1 - Math.min(1, t)) ** 3);

// ---- toque num número: a bolinha vai até ele e depois o traz para o marcador ----

export const IDA_DA_BOLINHA_MS = 160;
export const VOLTA_DA_BOLINHA_MS = 280;

const suave = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

// `delta`: quantos valores o número tocado está do marcador. `desvio` é a distância da
// bolinha ao marcador, também em valores. Na volta ela anda junto com o número.
export function quadroDoToque(de: number, delta: number, ms: number) {
  if (ms < IDA_DA_BOLINHA_MS) return { posicao: de, desvio: delta * suave(ms / IDA_DA_BOLINHA_MS), fim: false };
  const t = Math.min(1, (ms - IDA_DA_BOLINHA_MS) / VOLTA_DA_BOLINHA_MS);
  const andou = delta * suave(t);
  return { posicao: de + andou, desvio: delta - andou, fim: t === 1 };
}

// Ao arrastar ou girar, a bolinha anda junto com o número mais perto do marcador e, no meio do
// caminho entre dois, desliza para o próximo. Devolve o desvio em valores; 0 quando parado.
export function desvioNoGiro(posicao: number): number {
  const sobra = posicao - Math.round(posicao);
  return -sobra * (1 - (2 * sobra) ** 4);
}
