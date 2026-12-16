// O que o Resumo mostra depois de um foco. Os totais saem das sessões, nunca de contadores.
import type { Sessao } from '../dados/sessoesRepositorio';
import { segundosFocados } from './inicio';
import { sessaoContaNaTarefa } from './tarefas';

export const textoDoQueFalta = (feitas: number, estimativa: number): string => {
  const resta = estimativa - feitas;
  if (resta > 0) return resta === 1 ? 'falta 1' : `faltam ${resta}`;
  return resta === 0 ? 'estimativa atingida' : `${-resta} além da estimativa`;
};

// Abaixo de uma hora em minutos; acima, em horas com uma casa.
export function tempoNaTarefa(segundos: number): { valor: string; unidade: 'MIN' | 'H' } {
  const minutos = Math.round(segundos / 60);
  if (minutos < 60) return { valor: String(minutos), unidade: 'MIN' };
  return { valor: (segundos / 3600).toFixed(1).replace('.', ','), unidade: 'H' };
}

// `daTarefa` e `doDia` vêm sem as descartadas (o repositório já as tira).
export function montarResumo(sessao: Sessao, daTarefa: Sessao[], doDia: Sessao[]) {
  const focos = daTarefa.filter((s) => s.fase === 'foco');
  return {
    completa: sessao.estado === 'completa',
    focadoSeg: sessao.focadoSeg ?? 0,
    planejadoSeg: sessao.duracaoPlanejadaSeg,
    feitas: focos.filter(sessaoContaNaTarefa).length,
    totalSeg: segundosFocados(focos),
    pomodorosHoje: doDia.filter((s) => s.fase === 'foco' && s.estado === 'completa').length,
  };
}
