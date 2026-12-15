import { comparar, enesimoDiaDaSemana, proximoDiaDaSemana, proximoDiaDoMesOuUltimo, somarMeses, type Data } from '../utils/datas';

// dias: 0 = domingo ... 6 = sábado, igual ao getDay() do JavaScript.
export type Recorrencia =
  | { frequencia: 'semanal'; dias: number[] }
  | { frequencia: 'mensal'; diaDoMes: number }
  // n-ésimo dia da semana do mês: n de 1 a 5, ou -1 para o último ("última sexta do mês").
  | { frequencia: 'nesimo'; n: number; dia: number };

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
    if (o?.frequencia === 'nesimo' && (o.n === -1 || inteiroEntre(o.n, 1, 5)) && inteiroEntre(o.dia, 0, 6)) {
      return { frequencia: 'nesimo', n: o.n, dia: o.dia };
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
  if (recorrencia.frequencia === 'nesimo') {
    // Meses em que o n-ésimo dia não existe (5ª segunda) são pulados, nunca inventados.
    for (let i = 0; i < 24; i++) {
      const m = somarMeses({ ano: aPartirDe.ano, mes: aPartirDe.mes, dia: 1 }, i);
      const d = enesimoDiaDaSemana(m.ano, m.mes, recorrencia.n, recorrencia.dia);
      if (d && comparar(d, aPartirDe) >= 0) return d;
    }
    throw new Error('Recorrência sem próxima ocorrência');
  }
  if (!(recorrencia.diaDoMes >= 1 && recorrencia.diaDoMes <= 31)) throw new Error(`Dia do mês inválido: ${recorrencia.diaDoMes}`);
  // Dia 29, 30 ou 31 em mês mais curto vira o último dia do mês, em vez de pular o mês.
  return proximoDiaDoMesOuUltimo(aPartirDe, recorrencia.diaDoMes);
}
