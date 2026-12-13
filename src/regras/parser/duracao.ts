import { buscar, type Trecho } from './trechos';
import { FIM, INI } from './vocabulario';

// "2h", "1h30", "2h30min", "1 hora e 30 minutos", "3 horas", "45 min", "meia hora".
const R_MEIA_HORA = new RegExp(`${INI}meia\\s+hora${FIM}`);
const R_HORAS = new RegExp(
  `${INI}(\\d{1,2})\\s*horas?(?:\\s+e\\s+(?:(\\d{1,2})\\s*min(?:utos?)?|(meia)))?${FIM}`,
);
const R_H = new RegExp(`${INI}(\\d{1,2})h(?:rs?|s)?(\\d{2})?(?:\\s*min(?:utos?)?)?${FIM}`);
const R_MINUTOS = new RegExp(`${INI}(\\d{1,3})\\s*(?:minutos?|min)${FIM}`);

// Até 6 horas é duração; de 7 em diante é horário ("14h", "14 horas e 30 minutos").
// "às 2h" também é horário, e "daqui a 3 horas" é daqui a 3 horas, não uma tarefa de 3h.
const LIMITE_DE_HORAS = 6;
const ANTES_DE_HORARIO = /(?<![a-z0-9])as\s+$/;
// "14 horas e 30 minutos": os minutos pertencem a um horário que já foi reconhecido como tal.
const DEPOIS_DE_HORAS = /(?<![a-z0-9])(?:horas?|h)\s+e\s+$/;
const ANTES_DE_RELATIVO = /(?<![a-z0-9])(?:em|daqui\s+a|dentro\s+de)\s+$/;

export function extrairDuracao(n: string, ocupados: readonly Trecho[]): { minutos: number; trecho: Trecho } | null {
  const duracaoDeHoras = (m: RegExpExecArray) =>
    Number(m[1]) <= LIMITE_DE_HORAS &&
    !ANTES_DE_HORARIO.test(n.slice(0, m.index)) &&
    !ANTES_DE_RELATIVO.test(n.slice(0, m.index));

  let a = buscar(n, R_MEIA_HORA, ocupados);
  if (a) return { minutos: 30, trecho: a.trecho };

  a = buscar(n, R_HORAS, ocupados, (m) => duracaoDeHoras(m) && Number(m[2] ?? 0) <= 59);
  if (a) return { minutos: Number(a.m[1]) * 60 + (a.m[3] ? 30 : Number(a.m[2] ?? 0)), trecho: a.trecho };

  a = buscar(n, R_H, ocupados, (m) => duracaoDeHoras(m) && Number(m[2] ?? 0) <= 59);
  if (a) return { minutos: Number(a.m[1]) * 60 + Number(a.m[2] ?? 0), trecho: a.trecho };

  a = buscar(
    n,
    R_MINUTOS,
    ocupados,
    (m) => !ANTES_DE_RELATIVO.test(n.slice(0, m.index)) && !DEPOIS_DE_HORAS.test(n.slice(0, m.index)),
  );
  if (a) return { minutos: Number(a.m[1]), trecho: a.trecho };

  return null;
}
