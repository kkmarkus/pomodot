// Quando o app toca o som de fim de fase. Só contas: o player e os temporizadores ficam em
// servicos/som. Tudo em milissegundos de relógio (Date.now()).
import type { FaseSessao, Sessao } from '../dados/sessoesRepositorio';
import type { Ajustes } from './ajustes';
import { duracaoDaFase, fimPrevisto, proximaPausa } from './pomodoro';

// Atraso máximo para ainda tocar. O app volta do segundo plano com os temporizadores vencidos
// disparando de uma vez; tocar um aviso de um minuto atrás só confunde.
export const TOLERANCIA_MS = 3000;
// Dois fins a menos que isso um do outro são o mesmo aviso (o do banco e o calculado de antemão).
const MESMO_INSTANTE_MS = 1500;

// Os fins que ainda estão por vir para a sessão ativa, em ordem. Com pausa automática, o fim do
// foco é seguido pelo da pausa, mesmo que ninguém tenha aberto o app para o banco criá-la.
export interface FimDeFase {
  fimMs: number;
  fase: FaseSessao; // a fase que termina nesse instante
}

export function finsDaSessao(ativa: Sessao, doDia: Sessao[], ajustes: Ajustes): FimDeFase[] {
  if (ativa.estado !== 'ativa' || ativa.pausadoDesde) return []; // pausada nunca termina sozinha
  const fim = fimPrevisto(ativa).getTime();
  const esta = { fimMs: fim, fase: ativa.fase };
  if (ativa.fase !== 'foco' || !ajustes.pausaAutomatica) return [esta];
  // O foco que vai até o fim conta como completo para decidir entre a pausa curta e a longa.
  const dia = doDia.map((s) => (s.id === ativa.id ? { ...s, estado: 'completa' as const } : s));
  const pausa = proximaPausa(dia, ajustes);
  return [esta, { fimMs: fim + duracaoDaFase(pausa, ajustes) * 1000, fase: pausa }];
}

// O próximo fim a avisar: ainda não passou há mais que a tolerância e não é o último que tocou.
export function proximoSom(
  ativa: Sessao | null,
  doDia: Sessao[],
  ajustes: Ajustes,
  agoraMs: number,
  ultimoTocadoMs: number | null,
): number | null {
  if (!ajustes.somAoTerminar || !ativa) return null;
  const pendente = (fim: number) =>
    fim >= agoraMs - TOLERANCIA_MS && (ultimoTocadoMs === null || Math.abs(fim - ultimoTocadoMs) > MESMO_INSTANTE_MS);
  return finsDaSessao(ativa, doDia, ajustes).map((f) => f.fimMs).find(pendente) ?? null;
}

// Espera até o fim, sem compensação: o que passou do horário já foi descontado.
export const esperaAteOFim = (fimMs: number, agoraMs: number): number => Math.max(0, fimMs - agoraMs);

// Disparou com atraso demais (app em segundo plano, aparelho dormindo): melhor calar.
export const aindaVale = (fimMs: number, agoraMs: number): boolean => agoraMs - fimMs <= TOLERANCIA_MS;
