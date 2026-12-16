// Os números das Estatísticas. Tudo sai das tarefas e sessões gravadas; `agora` vem de fora.
import type { Sessao } from '../dados/sessoesRepositorio';
import type { Tarefa } from '../dados/tarefasRepositorio';
import { comparar, dataLocalDe, diaDaSemana, diasNoMes, hojeDe, paraIso, somarDias, somarMeses, type Data } from '../utils/datas';
import { emHoras, segundosFocados, sequenciaDeDias } from './inicio';
import { sessaoContaNaTarefa } from './tarefas';

export type Periodo = 'semana' | 'mes';

const DIAS_DE_META: Record<Periodo, number> = { semana: 5, mes: 22 }; // dias úteis
export const SEMANAS_DO_MAPA = 26;
const CORES_FIXAS = 5;

// Semana de domingo a sábado e mês do calendário (`fim` fica de fora). O trecho anterior para no
// mesmo dia e hora em que estamos: comparar um dia pela metade com um inteiro daria sempre "a menos".
export function limitesDoPeriodo(periodo: Periodo, agora: Date) {
  const hoje = hojeDe(agora);
  const noMesmoHorario = (d: Data) =>
    new Date(d.ano, d.mes - 1, d.dia, agora.getHours(), agora.getMinutes(), agora.getSeconds());

  if (periodo === 'semana') {
    const inicio = somarDias(hoje, -diaDaSemana(hoje));
    return { inicio, fim: somarDias(inicio, 7), inicioAnterior: somarDias(inicio, -7), corteAnterior: noMesmoHorario(somarDias(hoje, -7)) };
  }
  const inicio = { ...hoje, dia: 1 };
  const inicioAnterior = somarMeses(inicio, -1);
  // 31 de março não tem par em fevereiro: aí vale o mês anterior inteiro.
  const existe = hoje.dia <= diasNoMes(inicioAnterior.ano, inicioAnterior.mes);
  const corteAnterior = existe ? noMesmoHorario({ ...inicioAnterior, dia: hoje.dia }) : new Date(inicio.ano, inicio.mes - 1, 1);
  return { inicio, fim: somarMeses(inicio, 1), inicioAnterior, corteAnterior };
}

const ANTERIOR: Record<Periodo, { que: string; igual: string; frase: string }> = {
  semana: { que: 'NA SEMANA PASSADA', igual: 'À SEMANA PASSADA', frase: 'na semana passada' },
  mes: { que: 'NO MÊS PASSADO', igual: 'AO MÊS PASSADO', frase: 'no mês passado' },
};

// Na tela, o número e o "a mais"/"a menos" vão na etiqueta e o resto completa a frase, sem sinais; o leitor de tela
// ganha o "mesmo ponto". Menos de 6 minutos de diferença apareceria como "0,0H": melhor dizer
// que está igual.
export function textoDaComparacao(periodo: Periodo, diferencaSeg: number) {
  const { que, igual, frase } = ANTERIOR[periodo];
  if (Math.abs(diferencaSeg) < 360) {
    return { etiqueta: null, mais: false, resto: `IGUAL ${igual}`, porExtenso: `Igual ao mesmo ponto ${frase}.` };
  }
  const mais = diferencaSeg > 0;
  const lado = mais ? 'A MAIS' : 'A MENOS';
  const horas = emHoras(Math.abs(diferencaSeg));
  return { etiqueta: `${horas}H ${lado}`, mais, resto: `QUE ${que}`, porExtenso: `${horas} horas ${lado.toLowerCase()} que no mesmo ponto ${frase}.` };
}

// Uma sessão pertence ao dia em que começou.
const diaDe = (s: Sessao): string => paraIso(dataLocalDe(s.inicio));
const entre = (sessoes: Sessao[], de: Data, ate: Data): Sessao[] => {
  const [a, b] = [paraIso(de), paraIso(ate)];
  return sessoes.filter((s) => diaDe(s) >= a && diaDe(s) < b);
};

// ---- onde foi o tempo ----

// Ocorrências de uma tarefa repetida são tarefas separadas no banco: o nome as junta.
const chaveDe = (titulo: string): string => titulo.trim().toLocaleLowerCase('pt-BR');

export interface Atividade {
  chave: string;
  titulo: string;
  segundos: number;
}

export function tempoPorAtividade(sessoes: Sessao[], tarefas: Tarefa[]): Atividade[] {
  const titulos = new Map(tarefas.map((t) => [t.id, t.titulo]));
  const mapa = new Map<string, Atividade>();
  for (const s of sessoes) {
    const segundos = segundosFocados([s]);
    const titulo = titulos.get(s.tarefaId);
    if (!segundos || titulo === undefined) continue;
    const chave = chaveDe(titulo);
    const atividade = mapa.get(chave) ?? { chave, titulo, segundos: 0 };
    atividade.segundos += segundos;
    mapa.set(chave, atividade);
  }
  return [...mapa.values()].sort((a, b) => b.segundos - a.segundos || a.chave.localeCompare(b.chave));
}

// ---- mapa de 6 meses ----

export interface DiaDoMapa {
  iso: string;
  segundos: number;
  cor: number | null; // posição entre as cores fixas; null = atividade sem cor própria
}

// 26 colunas (semanas), 7 linhas (domingo a sábado). Dia que ainda não chegou é null.
function mapaDeFoco(sessoes: Sessao[], tarefas: Tarefa[], hoje: Data, corDe: (chave: string) => number | null): (DiaDoMapa | null)[][] {
  const porDia = new Map<string, Sessao[]>();
  for (const s of sessoes) {
    const dia = diaDe(s);
    porDia.set(dia, [...(porDia.get(dia) ?? []), s]);
  }
  const primeiro = somarDias(hoje, -diaDaSemana(hoje) - (SEMANAS_DO_MAPA - 1) * 7);
  return Array.from({ length: SEMANAS_DO_MAPA }, (_, semana) =>
    Array.from({ length: 7 }, (_, i) => {
      const dia = somarDias(primeiro, semana * 7 + i);
      if (comparar(dia, hoje) > 0) return null;
      const iso = paraIso(dia);
      const doDia = porDia.get(iso) ?? [];
      const principal = tempoPorAtividade(doDia, tarefas)[0];
      return { iso, segundos: segundosFocados(doDia), cor: principal ? corDe(principal.chave) : null };
    }),
  );
}

// ---- estimativas certas ----

// Só tarefas concluídas, estimadas e com algum tempo registrado. Diferença de até 1 sessão é acerto.
export function estimativasCertas(tarefas: Tarefa[], sessoes: Sessao[]): { certas: number; total: number; porcento: number } | null {
  const feitas = new Map<number, number>();
  for (const s of sessoes) if (sessaoContaNaTarefa(s)) feitas.set(s.tarefaId, (feitas.get(s.tarefaId) ?? 0) + 1);
  const medidas = tarefas.filter((t) => t.concluidaEm !== null && t.excluidaEm === null && t.estimativa > 0 && feitas.has(t.id));
  if (medidas.length === 0) return null;
  const certas = medidas.filter((t) => Math.abs(feitas.get(t.id)! - (t.estimativaInicial ?? t.estimativa)) <= 1).length;
  return { certas, total: medidas.length, porcento: Math.round((certas / medidas.length) * 100) };
}

// ---- tudo junto ----

export function montarEstatisticas(periodo: Periodo, tarefas: Tarefa[], sessoes: Sessao[], metaHorasDia: number, agora: Date) {
  const hoje = hojeDe(agora);
  const { inicio, fim, inicioAnterior, corteAnterior } = limitesDoPeriodo(periodo, agora);
  const doPeriodo = entre(sessoes, inicio, fim);
  const focoSeg = segundosFocados(doPeriodo);
  const anteriores = entre(sessoes, inicioAnterior, inicio).filter((s) => Date.parse(s.inicio) < corteAnterior.getTime());

  // As cores saem dos 6 meses, para o mapa e as barras falarem a mesma língua.
  const primeiroDoMapa = somarDias(hoje, -diaDaSemana(hoje) - (SEMANAS_DO_MAPA - 1) * 7);
  const comCor = tempoPorAtividade(entre(sessoes, primeiroDoMapa, somarDias(hoje, 1)), tarefas).slice(0, CORES_FIXAS);
  const corDe = (chave: string): number | null => {
    const i = comCor.findIndex((a) => a.chave === chave);
    return i < 0 ? null : i;
  };

  const atividades = tempoPorAtividade(doPeriodo, tarefas);
  return {
    focoSeg,
    metaSeg: metaHorasDia * DIAS_DE_META[periodo] * 3600,
    diferencaSeg: focoSeg - segundosFocados(anteriores),
    pomodoros: doPeriodo.filter((s) => s.fase === 'foco' && s.estado === 'completa').length,
    estimativas: estimativasCertas(tarefas, sessoes),
    sequencia: sequenciaDeDias(sessoes, hoje),
    mapa: mapaDeFoco(sessoes, tarefas, hoje, corDe),
    principais: atividades.slice(0, CORES_FIXAS).map((a) => ({ ...a, cor: corDe(a.chave) })),
    outrasSeg: atividades.slice(CORES_FIXAS).reduce((total, a) => total + a.segundos, 0),
    temFoco: segundosFocados(sessoes) > 0,
  };
}
