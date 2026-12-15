// Motor do timer. Nada conta segundos: tudo sai dos horários gravados na sessão e do "agora",
// então o tempo continua certo com o app fechado.
import type { FaseSessao, Sessao } from '../dados/sessoesRepositorio';
import { AJUSTES_PADRAO, type Ajustes } from './ajustes';

const PARTE_QUE_COMPLETA = 0.8;

export function duracaoDaFase(fase: FaseSessao, ajustes: Ajustes = AJUSTES_PADRAO): number {
  const minutos = { foco: ajustes.focoMin, pausa_curta: ajustes.pausaCurtaMin, pausa_longa: ajustes.pausaLongaMin };
  return minutos[fase] * 60;
}

// Tempo que de fato correu. Limitado entre 0 e a duração: se o relógio do aparelho mudar,
// o restante nunca fica negativo nem maior que a fase.
export function decorridoSeg(s: Sessao, agora: Date): number {
  const ate = s.fim ?? s.pausadoDesde ?? agora.toISOString();
  const seg = (Date.parse(ate) - Date.parse(s.inicio)) / 1000 - s.pausadoSeg;
  return Math.min(s.duracaoPlanejadaSeg, Math.max(0, seg));
}

export const restanteSeg = (s: Sessao, agora: Date): number => s.duracaoPlanejadaSeg - decorridoSeg(s, agora);

export function pausar(s: Sessao, agora: Date): Sessao {
  if (s.estado !== 'ativa' || s.pausadoDesde) return s;
  return { ...s, pausadoDesde: agora.toISOString() };
}

export function retomar(s: Sessao, agora: Date): Sessao {
  if (!s.pausadoDesde) return s;
  const pausa = Math.max(0, Math.round((agora.getTime() - Date.parse(s.pausadoDesde)) / 1000));
  return { ...s, pausadoSeg: s.pausadoSeg + pausa, pausadoDesde: null };
}

// Quando a fase acaba se ninguém pausar de novo.
export const fimPrevisto = (s: Sessao): Date =>
  new Date(Date.parse(s.inicio) + (s.duracaoPlanejadaSeg + s.pausadoSeg) * 1000);

// Sessão pausada nunca termina sozinha.
export const venceu = (s: Sessao, agora: Date): boolean =>
  s.estado === 'ativa' && !s.pausadoDesde && restanteSeg(s, agora) <= 0;

// Vale tanto para o ENCERRAR quanto para o 00:00. Se o tempo já tinha acabado (app fechado),
// o fim é a hora em que acabou, não a hora em que o app voltou.
export function encerrar(s: Sessao, agora: Date): Sessao {
  const focadoSeg = Math.round(decorridoSeg(s, agora));
  const fim = venceu(s, agora) ? fimPrevisto(s) : agora;
  return {
    ...retomar(s, agora),
    estado: focadoSeg >= s.duracaoPlanejadaSeg * PARTE_QUE_COMPLETA ? 'completa' : 'interrompida',
    fim: fim.toISOString(),
    focadoSeg,
  };
}

// ---- pausa que ficou por começar ----

const PRAZO_PARA_A_PAUSA_MS = 30 * 60_000;

// O foco que foi até 00:00 há pouco e não teve pausa nem outro foco depois. Quem sai da tela Foco
// nesse momento ainda consegue começar a pausa pelo Início. Recebe as sessões em ordem.
export function focoEsperandoPausa(sessoes: Sessao[], agora: Date): Sessao | null {
  // As que começam depois de agora (relógio mexido, dados de exemplo) não contam.
  const limite = agora.toISOString();
  const s = sessoes.filter((x) => x.inicio <= limite).at(-1);
  if (!s || s.fase !== 'foco') return null;
  const chegouAoFim = s.estado === 'ativa' ? venceu(s, agora) : (s.focadoSeg ?? 0) >= s.duracaoPlanejadaSeg;
  if (!chegouAoFim) return null;
  const fim = s.fim ? Date.parse(s.fim) : fimPrevisto(s).getTime();
  return agora.getTime() - fim <= PRAZO_PARA_A_PAUSA_MS ? s : null;
}

// ---- ciclo ----

export const inicioDoDia = (agora: Date): string =>
  new Date(agora.getFullYear(), agora.getMonth(), agora.getDate()).toISOString();

// Começo de amanhã: fecha o intervalo "hoje".
export const fimDoDia = (agora: Date): string =>
  new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() + 1).toISOString();

// Recebe as sessões de hoje, na ordem em que começaram: a contagem zera a cada dia e a cada
// pausa longa. Só foco completo avança.
export function focosNoCiclo(doDia: Sessao[]): number {
  let n = 0;
  for (const s of doDia) {
    if (s.fase === 'pausa_longa') n = 0;
    else if (s.fase === 'foco' && s.estado === 'completa') n++;
  }
  return n;
}

export const proximaPausa = (doDia: Sessao[], ajustes: Ajustes = AJUSTES_PADRAO): FaseSessao =>
  focosNoCiclo(doDia) >= ajustes.ciclosAteALonga ? 'pausa_longa' : 'pausa_curta';

// "2/4": o foco em andamento (ou recém-terminado) e a pausa que vem depois dele têm o mesmo número.
export function posicaoNoCiclo(doDia: Sessao[], atual: Sessao, ajustes: Ajustes = AJUSTES_PADRAO): number {
  const anteriores = focosNoCiclo(doDia.filter((s) => s.id < atual.id));
  const n = atual.fase === 'foco' ? anteriores + 1 : anteriores;
  return Math.min(ajustes.ciclosAteALonga, Math.max(1, n));
}

export const NOME_DA_FASE: Record<FaseSessao, string> = {
  foco: 'POMODORO',
  pausa_curta: 'PAUSA CURTA',
  pausa_longa: 'PAUSA LONGA',
};

// Arredonda para cima: 00:00 só aparece quando acabou mesmo.
export function formatarTempo(segundos: number): string {
  const total = Math.max(0, Math.ceil(segundos));
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}
