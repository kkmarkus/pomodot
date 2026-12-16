// Os avisos de fim de fase que viram notificação com o app fechado. Só contas: o agendamento fica em
// servicos/notificacoes. Tudo em milissegundos de relógio (Date.now()).
import type { Sessao } from '../dados/sessoesRepositorio';
import type { Ajustes } from './ajustes';
import { fimPrevisto } from './pomodoro';
import { finsDaSessao } from './som';

export interface AvisoDeFim {
  id: string; // por posição: agendar de novo com o mesmo id substitui o aviso anterior
  quandoMs: number;
  titulo: string;
  corpo: string;
}

// Os ids possíveis, para o serviço cancelar tudo o que pode estar agendado.
export const IDS_DOS_AVISOS_DE_FIM = ['fimDeFase1', 'fimDeFase2'] as const;

// Um aviso para menos que isso à frente já não chega a tempo de valer: o app está aberto e toca o som.
const MARGEM_MS = 1000;

const TEXTOS = {
  foco: { titulo: 'Foco terminou', corpo: 'Hora de uma pausa.' },
  pausa_curta: { titulo: 'Pausa terminou', corpo: 'Hora de voltar ao foco.' },
  pausa_longa: { titulo: 'Pausa terminou', corpo: 'Hora de voltar ao foco.' },
} as const;

// Um aviso por fim de fase ainda por vir da sessão ativa (com pausa automática, o do foco e o da pausa).
// Pausada, encerrada ou sem sessão: nenhum, e quem agenda cancela o que existia.
export function avisosDeFim(ativa: Sessao | null, doDia: Sessao[], ajustes: Ajustes, agoraMs: number): AvisoDeFim[] {
  if (!ajustes.notificacoes || !ativa) return [];
  return finsDaSessao(ativa, doDia, ajustes)
    .filter((f) => f.fimMs > agoraMs + MARGEM_MS)
    .map((f, i) => ({ id: IDS_DOS_AVISOS_DE_FIM[i], quandoMs: f.fimMs, ...TEXTOS[f.fase] }));
}

export interface Acompanhamento {
  titulo: string;
  corpo: string;
  fimMs: number | null; // o fim previsto, para o cronômetro regressivo; null = pausado, sem contagem
}

const NOME_DA_FASE_NO_AVISO = { foco: 'Foco', pausa_curta: 'Pausa curta', pausa_longa: 'Pausa longa' } as const;
const hhmm = (ms: number): string => {
  const d = new Date(ms);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

// A notificação que acompanha a sessão enquanto a pessoa está fora da tela do Foco (em outra tela ou
// com o app em segundo plano). Ela leva o fim previsto: o Android desenha e atualiza sozinho a contagem
// regressiva (módulo nativo pomodot-contagem), e a hora do fim fica no texto, para quem não tem o módulo.
// Sessão pausada diz que está pausada, sem contagem.
export function acompanhamentoDoFoco(
  ativa: Sessao | null,
  ajustes: Ajustes,
  foraDaTelaDoFoco: boolean,
): Acompanhamento | null {
  if (!ajustes.notificacoes || !ajustes.acompanhamento || !ativa || ativa.estado !== 'ativa' || !foraDaTelaDoFoco) return null;
  const nome = NOME_DA_FASE_NO_AVISO[ativa.fase];
  if (ativa.pausadoDesde) return { titulo: `${nome} pausado`, corpo: 'Toque para voltar ao Foco.', fimMs: null };
  const fimMs = fimPrevisto(ativa).getTime();
  return { titulo: `${nome} em andamento`, corpo: `Termina às ${hhmm(fimMs)}. Toque para voltar.`, fimMs };
}
