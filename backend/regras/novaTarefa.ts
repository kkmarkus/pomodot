// Regras da tela Nova/Editar tarefa: juntam o que o parser leu com o que a pessoa escolheu.
import type { DadosTarefa, Tarefa } from '../dados/tarefasRepositorio';
import { comparar, deIso, hojeDe, horaDe, paraIso, somarDias, type Data } from '../utils/datas';
import { AJUSTES_PADRAO } from './ajustes';
import type { TarefaInterpretada } from './parser';
import { proximaOcorrencia } from './recorrencia';
import type { Mudanca } from './textoDaTarefa';

export const ESTIMATIVA_MAXIMA = 12;

// Data, hora e repetição vivem no texto (ver textoDaTarefa.ts); aqui fica só o que não tem como ser escrito.
export interface Escolhas {
  // Pomodoros escolhidos, pela posição da linha; vazio = a pessoa não mexeu naquele seletor.
  estimativas: (number | undefined)[];
  // Linhas cuja sugestão a pessoa já usou: o aviso não volta a perguntar.
  avisosDispensados: string[];
}

export const SEM_ESCOLHAS: Escolhas = { estimativas: [], avisosDispensados: [] };

export const comEstimativa = (e: Escolhas, indice: number, valor: number): Escolhas => {
  const estimativas = [...e.estimativas];
  estimativas[indice] = valor;
  return { ...e, estimativas };
};

export const limitarEstimativa = (n: number): number => Math.min(ESTIMATIVA_MAXIMA, Math.max(0, n));

export const avisoVisivel = (lida: TarefaInterpretada, escolhas: Escolhas) =>
  escolhas.avisosDispensados.includes(lida.linha) ? undefined : lida.avisos[0];

export function montarRascunho(lida: TarefaInterpretada, estimativa?: number): Required<DadosTarefa> {
  return comPrazo(
    {
      titulo: lida.titulo,
      prazoData: lida.prazoData,
      prazoHora: lida.prazoHora,
      recorrencia: lida.recorrencia,
      estimativa: limitarEstimativa(estimativa ?? lida.estimativa ?? 1),
    },
    lida.prazoData,
  );
}

export const montarRascunhos = (lidas: TarefaInterpretada[], escolhas: Escolhas): Required<DadosTarefa>[] =>
  lidas.map((t, i) => montarRascunho(t, escolhas.estimativas[i]));

// Sem prazo e sem problema a resolver: a tela oferece os atalhos de data.
export const mostrarChips = (lida: TarefaInterpretada): boolean => lida.prazoData === null && lida.avisos.length === 0;

// Hora escrita, mas ainda sem um dia (há um problema na data para resolver).
export const horaSemDia = (lida: TarefaInterpretada): boolean =>
  lida.prazoHora === null && lida.trechos.some((t) => t.campo === 'hora') &&
  !lida.avisos.some((a) => a.codigo === 'hora_invalida');

export const podeSalvar = (rascunhos: DadosTarefa[]): boolean =>
  rascunhos.length > 0 && rascunhos.every((r) => r.titulo !== '');

// Número (a partir de 1) da primeira linha que só tem data ou hora; null se todas têm o que fazer.
export function linhaSemTitulo(rascunhos: DadosTarefa[]): number | null {
  const i = rascunhos.findIndex((r) => r.titulo === '');
  return i < 0 ? null : i + 1;
}

// Por que o SALVAR está apagado quando só falta o que fazer. Com uma linha só, não há número a citar.
export function mensagemSemTitulo(rascunhos: DadosTarefa[]): string | null {
  const n = linhaSemTitulo(rascunhos);
  if (n === null) return null;
  return rascunhos.length > 1 ? `A linha ${n} só tem data ou hora: escreva o que fazer nela.` : 'Só tem data ou hora: escreva o que fazer.';
}

// O botão diz o que vai ficar de fora: algo escrito como data que não virou prazo.
export function rotuloDoSalvar(lidas: TarefaInterpretada[], rascunhos: DadosTarefa[]): string {
  const semPrazo = lidas.filter((t, i) => t.avisos.length > 0 && !rascunhos[i].prazoData).length;
  if (rascunhos.length > 1) return `SALVAR ${rascunhos.length} TAREFAS${semPrazo ? ` · ${semPrazo} SEM PRAZO` : ''}`;
  return semPrazo ? 'SALVAR SEM PRAZO' : 'SALVAR TAREFA';
}

export const opcoesDePrazo = (hoje: Data) =>
  ([['HOJE', 0], ['AMANHÃ', 1], ['+1 SEMANA', 7]] as const).map(([rotulo, dias]) => ({
    rotulo,
    data: paraIso(somarDias(hoje, dias)),
  }));

export const minutosEstimados = (pomodoros: number, focoMin: number = AJUSTES_PADRAO.focoMin): number => pomodoros * focoMin;

export const paraEdicao = (t: Tarefa): Required<DadosTarefa> => ({
  titulo: t.titulo,
  prazoData: t.prazoData,
  prazoHora: t.prazoHora,
  recorrencia: t.recorrencia,
  estimativa: t.estimativa,
});

// Hora e repetição não existem sem data.
export const comPrazo = (d: Required<DadosTarefa>, prazoData: string | null): Required<DadosTarefa> =>
  prazoData ? { ...d, prazoData } : { ...d, prazoData, prazoHora: null, recorrencia: null };

// Edição por toque de uma tarefa já criada: as mesmas regras de quando o card escreve no texto.
export function aplicarMudanca(d: Required<DadosTarefa>, m: Mudanca, agora: Date): Required<DadosTarefa> {
  if (m.data === null) return comPrazo(d, null);
  const recorrencia = m.recorrencia !== undefined ? m.recorrencia : d.recorrencia;
  const prazoHora = m.hora !== undefined ? m.hora : d.prazoHora;
  const hoje = hojeDe(agora);
  // Hora já passada sem dia definido vale para amanhã, como no parser.
  const aPartirDeHoje = prazoHora && prazoHora < horaDe(agora) ? somarDias(hoje, 1) : hoje;

  let prazoData = m.data ?? d.prazoData;
  if (recorrencia && (m.data || m.recorrencia)) {
    // A data escolhida (ou a que já estava, se ainda não passou) é o começo da repetição.
    const atual = prazoData ? deIso(prazoData) : null;
    const inicio = m.data ? atual! : atual && comparar(atual, hoje) >= 0 ? atual : aPartirDeHoje;
    prazoData = paraIso(proximaOcorrencia(recorrencia, inicio));
  } else if (!prazoData && m.hora) {
    prazoData = paraIso(aPartirDeHoje);
  }
  return comPrazo({ ...d, prazoData, prazoHora, recorrencia }, prazoData);
}
