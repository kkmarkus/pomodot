// Quando o Standby liga e desliga. Só contas: o sensor, o giro e o brilho ficam em servicos/standby.

export type Posicao = 'retrato' | 'paisagem';

const INCLINACAO_MINIMA = 0.75; // em g; abaixo disso o aparelho está deitado ou no meio do giro
const FOLGA = 0.2;

// Eixos do aparelho: x atravessa a tela, y vai de baixo para cima. Deitado na mesa, a gravidade
// fica em z e nenhum dos dois passa do mínimo. O lado para onde girou não importa.
export function lerPosicao({ x, y }: { x: number; y: number }): Posicao | null {
  const [ax, ay] = [Math.abs(x), Math.abs(y)];
  if (ax >= INCLINACAO_MINIMA && ax > ay + FOLGA) return 'paisagem';
  if (ay >= INCLINACAO_MINIMA && ay > ax + FOLGA) return 'retrato';
  return null;
}

// Quanto tempo a posição precisa se manter: evita que uma mexida no celular ligue ou desligue.
export const ESPERA_MS: Record<Posicao, number> = { paisagem: 1500, retrato: 1000 };

export interface Detector {
  posicao: Posicao | null; // a confirmada; null = ainda não se sabe
  candidata: Posicao | null;
  desde: number;
}

export const detectorEm = (posicao: Posicao | null): Detector => ({ posicao, candidata: null, desde: 0 });

export function observar(d: Detector, lida: Posicao | null, agora: number): Detector {
  // Deitado ou de volta à posição atual: a contagem recomeça do zero.
  if (lida === null || lida === d.posicao) return d.candidata === null ? d : { ...d, candidata: null };
  if (lida !== d.candidata) return { ...d, candidata: lida, desde: agora };
  return agora - d.desde >= ESPERA_MS[lida] ? detectorEm(lida) : d;
}

// Precisa do ajuste ligado e de um pomodoro em andamento (pausado conta).
export const podeEntrarEmStandby = (ligado: boolean, sessao: { estado: string } | null): boolean =>
  ligado && sessao?.estado === 'ativa';
