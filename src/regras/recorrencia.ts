import { comparar, proximoDiaDaSemana, proximoDiaDoMes, type Data } from '../utils/datas';

// dias: 0 = domingo ... 6 = sábado, igual ao getDay() do JavaScript.
export type Recorrencia =
  | { frequencia: 'semanal'; dias: number[] }
  | { frequencia: 'mensal'; diaDoMes: number };

const inteiroEntre = (v: unknown, min: number, max: number): v is number =>
  Number.isInteger(v) && (v as number) >= min && (v as number) <= max;

// O JSON vem do banco (ou de um backup), então nunca é confiável: inválido vira null.
export function lerRecorrencia(json: string | null): Recorrencia | null {
  if (json === null) return null;
  try {
    const o = JSON.parse(json);
    if (o?.frequencia === 'semanal' && Array.isArray(o.dias) && o.dias.length > 0 && o.dias.every((d: unknown) => inteiroEntre(d, 0, 6))) {
      return { frequencia: 'semanal', dias: o.dias };
    }
    if (o?.frequencia === 'mensal' && inteiroEntre(o.diaDoMes, 1, 31)) {
      return { frequencia: 'mensal', diaDoMes: o.diaDoMes };
    }
  } catch {
    // JSON quebrado cai no null abaixo
  }
  return null;
}

// Primeira data da recorrência a partir de `aPartirDe` (inclusive). O parser usa
// para o prazo inicial; concluir uma tarefa recorrente usará para criar a próxima
// (passando o dia seguinte ao da ocorrência concluída).
export function proximaOcorrencia(recorrencia: Recorrencia, aPartirDe: Data): Data {
  if (recorrencia.frequencia === 'semanal') {
    return recorrencia.dias
      .map((dia) => proximoDiaDaSemana(aPartirDe, dia, true))
      .reduce((menor, d) => (comparar(d, menor) < 0 ? d : menor));
  }
  const data = proximoDiaDoMes(aPartirDe, recorrencia.diaDoMes);
  if (!data) throw new Error(`Dia do mês inválido: ${recorrencia.diaDoMes}`);
  return data;
}
