// Geometria do dial de pontos, sem React nem SVG: o componente só desenha o que sai daqui.
// O mesmo cálculo serve ao Foco e ao Standby, então os dois ficam idênticos.

const LADO = 25; // grade 25x25, recortada num círculo de raio 12,5 (como na demo)
const RAIO_DA_GRADE = 12.5;
const VOLTA = Math.PI * 2;

export interface PontoDoDial {
  dx: number; // colunas a partir do centro (-12 a 12)
  dy: number; // linhas a partir do centro; negativo = para cima
  angulo: number; // 0 no topo, cresce no sentido horário até 2π
}

let grade: readonly PontoDoDial[] | null = null;

// A grade nunca muda: calculada uma vez só.
export function gradeDoDial(): readonly PontoDoDial[] {
  if (grade) return grade;
  const meio = (LADO - 1) / 2;
  const pontos: PontoDoDial[] = [];
  for (let linha = 0; linha < LADO; linha++) {
    for (let coluna = 0; coluna < LADO; coluna++) {
      const dx = coluna - meio;
      const dy = linha - meio;
      if (dx * dx + dy * dy > RAIO_DA_GRADE * RAIO_DA_GRADE) continue;
      const angulo = Math.atan2(dx, -dy);
      pontos.push({ dx, dy, angulo: angulo < 0 ? angulo + VOLTA : angulo });
    }
  }
  grade = pontos;
  return pontos;
}

export const limitarFracao = (fracao: number): number => (Number.isFinite(fracao) ? Math.min(1, Math.max(0, fracao)) : 0);

// `fracao` é a parte que ainda resta (1 = tempo cheio). Fica aceso o arco que vai do topo, no sentido
// horário, até `fracao` de volta; o que se apaga é o fim dele, que recua pelo lado esquerdo do topo
// (a mesma regra da demo). O ponto do centro só apaga quando o tempo acaba.
export function pontoAceso(ponto: PontoDoDial, fracao: number): boolean {
  const f = limitarFracao(fracao);
  if (ponto.dx === 0 && ponto.dy === 0) return f > 0;
  return ponto.angulo < f * VOLTA;
}

// 1 traço por minuto até 30 min; acima disso, 1 a cada 2 min.
export function quantidadeDeTracos(duracaoSeg: number): number {
  const minutos = duracaoSeg / 60;
  if (!(minutos > 0)) return 1;
  return Math.max(1, Math.ceil(minutos / (minutos > 30 ? 2 : 1)));
}

// Arredonda para cima: enquanto sobra um pedaço do último traço, ele continua aceso.
export const tracosAcesos = (fracao: number, total: number): number => Math.ceil(limitarFracao(fracao) * total);

export function posicaoDoTraco(indice: number, total: number, tamanho: number) {
  const c = tamanho / 2;
  const angulo = (VOLTA * indice) / total;
  const externo = c - 2;
  const interno = externo - tamanho * 0.03;
  return {
    x1: c + externo * Math.sin(angulo),
    y1: c - externo * Math.cos(angulo),
    x2: c + interno * Math.sin(angulo),
    y2: c - interno * Math.cos(angulo),
  };
}

const num = (n: number) => String(Math.round(n * 100) / 100);

// Círculos num único caminho SVG (dois arcos cada): ~490 pontos viram 2 elementos de tela
// em vez de ~490, o que mantém a atualização a cada segundo leve.
export function caminhoDosPontos(centros: { x: number; y: number }[], raio: number): string {
  return centros
    .map(({ x, y }) => `M${num(x - raio)} ${num(y)}a${num(raio)} ${num(raio)} 0 1 0 ${num(2 * raio)} 0a${num(raio)} ${num(raio)} 0 1 0 ${num(-2 * raio)} 0`)
    .join('');
}

export interface DadosDoDial {
  pontosAcesos: string;
  pontosApagados: string;
  tracosAcesos: string;
  tracosApagados: string;
  raioDoAnel: number;
  raioDoPonto: number;
}

export function montarDial({ tamanho, fracao, duracaoSeg }: { tamanho: number; fracao: number; duracaoSeg: number }): DadosDoDial {
  const c = tamanho / 2;
  const celula = tamanho / 33;
  const raioDoPonto = celula * 0.25;

  const acesos: { x: number; y: number }[] = [];
  const apagados: { x: number; y: number }[] = [];
  for (const p of gradeDoDial()) {
    (pontoAceso(p, fracao) ? acesos : apagados).push({ x: c + p.dx * celula, y: c + p.dy * celula });
  }

  const total = quantidadeDeTracos(duracaoSeg);
  const quantosAcesos = tracosAcesos(fracao, total);
  const tracosDe = (de: number, ate: number) => {
    let caminho = '';
    for (let i = de; i < ate; i++) {
      const t = posicaoDoTraco(i, total, tamanho);
      caminho += `M${num(t.x1)} ${num(t.y1)}L${num(t.x2)} ${num(t.y2)}`;
    }
    return caminho;
  };

  return {
    pontosAcesos: caminhoDosPontos(acesos, raioDoPonto),
    pontosApagados: caminhoDosPontos(apagados, raioDoPonto),
    tracosAcesos: tracosDe(0, quantosAcesos),
    tracosApagados: tracosDe(quantosAcesos, total),
    raioDoAnel: tamanho * 0.415,
    raioDoPonto,
  };
}
