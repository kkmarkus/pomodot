// Os números do Início. Tudo sai das tarefas e sessões gravadas; nenhum contador guardado.
import type { Sessao } from '../dados/sessoesRepositorio';
import { dataLocalDe, diaDaSemana, hojeDe, paraIso, somarDias, type Data } from '../utils/datas';
import { agruparTarefas, DIAS_CURTOS, MESES_CURTOS, type TarefaDaLista } from './tarefas';

export function cabecalho(agora: Date): { data: string; saudacao: string } {
  const hoje = hojeDe(agora);
  const hora = agora.getHours();
  return {
    data: `${DIAS_CURTOS[diaDaSemana(hoje)]} · ${hoje.dia} ${MESES_CURTOS[hoje.mes - 1]}`,
    saudacao: hora < 12 ? 'BOM DIA' : hora < 18 ? 'BOA TARDE' : 'BOA NOITE',
  };
}

// Só foco conta: o tempo das pausas fica de fora. A sessão aberta ainda não tem tempo gravado.
export const segundosFocados = (sessoes: Sessao[]): number =>
  sessoes.reduce((total, s) => (s.fase === 'foco' ? total + (s.focadoSeg ?? 0) : total), 0);

export const emHoras = (segundos: number): string => (segundos / 3600).toFixed(1).replace('.', ',');

// Uma sessão pertence ao dia em que começou.
function segundosPorDia(sessoes: Sessao[]): Map<string, number> {
  const mapa = new Map<string, number>();
  for (const s of sessoes) {
    const dia = paraIso(dataLocalDe(s.inicio));
    mapa.set(dia, (mapa.get(dia) ?? 0) + segundosFocados([s]));
  }
  return mapa;
}

export interface DiaDaSemana {
  iso: string;
  letra: string;
  segundos: number;
  ehHoje: boolean;
}

// Semana do calendário, de domingo a sábado.
export function semanaDeFoco(sessoes: Sessao[], hoje: Data): DiaDaSemana[] {
  const porDia = segundosPorDia(sessoes);
  const domingo = somarDias(hoje, -diaDaSemana(hoje));
  return Array.from({ length: 7 }, (_, i) => {
    const dia = somarDias(domingo, i);
    const iso = paraIso(dia);
    return { iso, letra: DIAS_CURTOS[diaDaSemana(dia)][0], segundos: porDia.get(iso) ?? 0, ehHoje: iso === paraIso(hoje) };
  });
}

// Dias seguidos com algum foco. Sem foco ainda hoje, a contagem parte de ontem: a sequência só se
// perde quando um dia inteiro passa em branco.
export function sequenciaDeDias(sessoes: Sessao[], hoje: Data): number {
  const porDia = segundosPorDia(sessoes);
  const focou = (d: Data) => (porDia.get(paraIso(d)) ?? 0) > 0;
  let dia = focou(hoje) ? hoje : somarDias(hoje, -1);
  let n = 0;
  while (focou(dia)) {
    n++;
    dia = somarDias(dia, -1);
  }
  return n;
}

// ---- aviso de atrasadas ----

export function avisoDeAtrasadas<T extends TarefaDaLista>(tarefas: T[], agora: Date) {
  const { atrasadas } = agruparTarefas(tarefas, agora); // já vem da mais antiga para a mais nova
  return atrasadas.length === 0 ? null : { maisUrgente: atrasadas[0], quantidade: atrasadas.length, ids: atrasadas.map((t) => t.id) };
}

// O aviso dispensado fica escondido até o app ser fechado, ou até outra tarefa atrasar.
export const avisoFoiDispensado = (dispensadas: number[], ids: number[]): boolean => ids.every((id) => dispensadas.includes(id));
