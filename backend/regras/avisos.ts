// Os avisos de fim de fase que viram notificação com o app fechado. Só contas: o agendamento fica em
// servicos/notificacoes. Tudo em milissegundos de relógio (Date.now()).
import type { Sessao } from '../dados/sessoesRepositorio';
import type { Ajustes } from './ajustes';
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
