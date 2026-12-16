import type { Data } from '../../utils/datas';
import { diaDaSemana } from '../../utils/datas';
import type { Recorrencia } from '../recorrencia';
import { buscar, type Trecho } from './trechos';
import { DIAS_SEMANA, FIM, INI, PADRAO_DIA } from './vocabulario';

const DIA = `(?:${PADRAO_DIA})s?(?:-feiras?)?`;
const R_MENSAL_POR_DIA = new RegExp(`${INI}todo\\s+dia\\s+(\\d{1,2})(?![0-9/:h])(?:\\s+d[eo]\\s+(?:cada\\s+|todo\\s+)?mes)?${FIM}`);
// "toda terça", "toda terça e quinta", "todas as segundas, quartas e sextas"
const R_SEMANAL_DIAS = new RegExp(
  `${INI}tod[oa]s?\\s+(?:[oa]s\\s+)?${DIA}(?:\\s*(?:,|e)\\s*(?:[oa]s\\s+)?${DIA})*${FIM}`,
);
const ORDINAIS: Record<string, number> = { primeir: 1, segund: 2, terceir: 3, quart: 4, ultim: -1 };
// "primeira segunda do mês", "toda última sexta do mês", "quarta quinta de cada mês"
const R_NESIMO = new RegExp(
  `${INI}(?:tod[oa]s?\\s+(?:[oa]s\\s+)?)?(primeir|segund|terceir|quart|ultim)[oa]\\s+(${PADRAO_DIA})(?:-feira)?\\s+d[eo]\\s+(?:cada\\s+|todo\\s+)?mes${FIM}`,
);
const R_DIARIA = new RegExp(`${INI}(?:diariamente|todos\\s+os\\s+dias|todo\\s+santo\\s+dia|todo\\s+dia${FIM}(?!\\s+\\d))`);
const R_MENSAL_GENERICA = new RegExp(`${INI}(?:todo\\s+mes|mensalmente|todos\\s+os\\s+meses)${FIM}`);
const R_SEMANAL_GENERICA = new RegExp(`${INI}(?:toda\\s+semana|semanalmente|todas\\s+as\\s+semanas)${FIM}`);

const TODOS_OS_DIAS = [0, 1, 2, 3, 4, 5, 6];

// A recorrência vem antes do intervalo e da data: "toda sexta" não pode virar só "sexta".
export function extrairRecorrenciaTexto(
  n: string,
  hoje: Data,
  ocupados: readonly Trecho[],
): { recorrencia: Recorrencia; trecho: Trecho } | null {
  const nesimo = buscar(n, R_NESIMO, ocupados);
  if (nesimo) {
    const recorrencia: Recorrencia = { frequencia: 'nesimo', n: ORDINAIS[nesimo.m[1]], dia: DIAS_SEMANA[nesimo.m[2]] };
    return { recorrencia, trecho: nesimo.trecho };
  }

  let a = buscar(n, R_MENSAL_POR_DIA, ocupados, (m) => Number(m[1]) >= 1 && Number(m[1]) <= 31);
  if (a) return { recorrencia: { frequencia: 'mensal', diaDoMes: Number(a.m[1]) }, trecho: a.trecho };

  if ((a = buscar(n, R_SEMANAL_DIAS, ocupados))) {
    const dias = new Set<number>();
    for (const [nome, indice] of Object.entries(DIAS_SEMANA)) {
      if (new RegExp(`${INI}${nome}`).test(a.m[0])) dias.add(indice);
    }
    return { recorrencia: { frequencia: 'semanal', dias: [...dias].sort((x, y) => x - y) }, trecho: a.trecho };
  }

  // "Todo dia" é semanal com os 7 dias: não precisa de um tipo a mais no banco.
  if ((a = buscar(n, R_DIARIA, ocupados))) {
    return { recorrencia: { frequencia: 'semanal', dias: TODOS_OS_DIAS }, trecho: a.trecho };
  }
  if ((a = buscar(n, R_MENSAL_GENERICA, ocupados))) {
    return { recorrencia: { frequencia: 'mensal', diaDoMes: hoje.dia }, trecho: a.trecho };
  }
  if ((a = buscar(n, R_SEMANAL_GENERICA, ocupados))) {
    return { recorrencia: { frequencia: 'semanal', dias: [diaDaSemana(hoje)] }, trecho: a.trecho };
  }
  return null;
}
