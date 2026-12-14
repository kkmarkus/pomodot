// Histórico de sessões de uma tarefa, como aparece na tela de editar.
import type { Sessao } from '../dados/sessoesRepositorio';
import { dataLocalDe, horaDe, paraIso, type Data } from '../utils/datas';
import { descricaoDoPrazo } from './tarefas';

// Só sessões de foco já fechadas, da mais nova para a mais antiga.
export const sessoesDoHistorico = (sessoes: Sessao[]): Sessao[] =>
  sessoes.filter((s) => s.fase === 'foco' && s.estado !== 'ativa').reverse();

export function textoDaSessao(s: Sessao, hoje: Data): { quando: string; detalhe: string } {
  const prazoData = paraIso(dataLocalDe(s.inicio));
  const dia = descricaoDoPrazo({ prazoData, prazoHora: null, recorrencia: null }, hoje).texto;
  const minutos = Math.round((s.focadoSeg ?? 0) / 60);
  return {
    quando: `${dia} · ${horaDe(new Date(s.inicio))}`,
    detalhe: `${minutos} MIN · ${s.estado === 'completa' ? 'COMPLETA' : 'INTERROMPIDA'}`,
  };
}
