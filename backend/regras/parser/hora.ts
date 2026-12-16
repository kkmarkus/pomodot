import { buscar, type Trecho } from './trechos';
import { FIM, INI } from './vocabulario';

export type ResultadoHora =
  | { invalida: false; hora: number; minuto: number; trechos: Trecho[] }
  | { invalida: true; trechos: Trecho[] };

const PERIODO = '(manha|tarde|noite|madrugada)';

const R_MEIO_DIA = new RegExp(`${INI}meio[ -]?dia${FIM}`);
const R_MEIA_NOITE = new RegExp(`${INI}meia[ -]?noite${FIM}`);
// "3 da tarde", "7h30 da noite", "9:15 de manhã"
const R_NUMERO_PERIODO = new RegExp(`${INI}(\\d{1,2})(?::(\\d{2})|h(\\d{2})?)?\\s+(?:da|de)\\s+${PERIODO}${FIM}`);
const R_DOIS_PONTOS = new RegExp(`${INI}(\\d{1,2}):(\\d{2})${FIM}`);
// 19h, 19hr, 19hrs, 19hs, 19h30
const R_H = new RegExp(`${INI}(\\d{1,2})h(?:rs?|s)?(\\d{2})?${FIM}`);
// "às 14 horas" / "14 horas e 30 minutos". Sem "às" ou minutos, "3 horas" é duração
// ("estudar 3 horas"), não horário.
const R_AS_HORAS = new RegExp(`${INI}as\\s+(\\d{1,2})\\s*horas?(?:\\s+e\\s+(\\d{1,2})\\s*minutos?)?${FIM}`);
const R_HORAS_MINUTOS = new RegExp(`${INI}(\\d{1,2})\\s*horas?\\s+e\\s+(\\d{1,2})\\s*minutos?${FIM}`);
const R_AS_NUMERO = new RegExp(`${INI}as\\s+(\\d{1,2})${FIM}(?![/:])`);
const R_PERIODO = new RegExp(`${INI}(?:de|pela|na|nesta|esta|a)\\s+(manha|tarde|noite)${FIM}`);

const PADRAO_DO_PERIODO: Record<string, number> = { manha: 9, tarde: 15, noite: 20 };

// "3 da tarde" = 15h; "12 da noite" = meia-noite; "7 da noite" = 19h.
function aplicarPeriodo(hora: number, periodo: string): number {
  if (periodo === 'tarde') return hora >= 1 && hora <= 11 ? hora + 12 : hora;
  if (periodo === 'noite') return hora === 12 ? 0 : hora >= 6 && hora <= 11 ? hora + 12 : hora;
  if (periodo === 'madrugada') return hora === 12 ? 0 : hora;
  return hora; // manhã
}

const ok = (hora: number, minuto: number, trechos: Trecho[]): ResultadoHora => ({ invalida: false, hora, minuto, trechos });
const invalida = (trechos: Trecho[]): ResultadoHora => ({ invalida: true, trechos });
const dentro = (hora: number, minuto: number) => hora <= 23 && minuto <= 59;

export function extrairHora(n: string, ocupados: readonly Trecho[]): ResultadoHora | null {
  const achar = (re: RegExp, aceitar?: (m: RegExpExecArray) => boolean) => buscar(n, re, ocupados, aceitar);

  const meioDia = achar(R_MEIO_DIA);
  if (meioDia) return ok(12, 0, [meioDia.trecho]);
  const meiaNoite = achar(R_MEIA_NOITE);
  if (meiaNoite) return ok(0, 0, [meiaNoite.trecho]);

  const comPeriodo = achar(R_NUMERO_PERIODO);
  if (comPeriodo) {
    const minuto = Number(comPeriodo.m[2] ?? comPeriodo.m[3] ?? 0);
    const hora = Number(comPeriodo.m[1]);
    if (!dentro(hora, minuto)) return invalida([comPeriodo.trecho]);
    return ok(aplicarPeriodo(hora, comPeriodo.m[4]), minuto, [comPeriodo.trecho]);
  }

  const asHoras = achar(R_AS_HORAS, (m) => dentro(Number(m[1]), Number(m[2] ?? 0)));
  if (asHoras) return ok(Number(asHoras.m[1]), Number(asHoras.m[2] ?? 0), [asHoras.trecho]);
  const horasMinutos = achar(R_HORAS_MINUTOS, (m) => dentro(Number(m[1]), Number(m[2])));
  if (horasMinutos) return ok(Number(horasMinutos.m[1]), Number(horasMinutos.m[2]), [horasMinutos.trecho]);

  // Formas "numéricas": podem vir acompanhadas de um período solto ("às 8 à noite").
  let hora: number;
  let minuto = 0;
  let trechos: Trecho[];
  let ambiguaSemPeriodo = false; // "às 3" sem nada ao lado: de 1 a 6 vira tarde

  const doisPontos = achar(R_DOIS_PONTOS);
  const h = achar(R_H, (m) => m[2] !== undefined || Number(m[1]) <= 23); // "35h" sozinho é só um número
  const asNumero = achar(R_AS_NUMERO, (m) => Number(m[1]) <= 23);

  if (doisPontos && (!h || doisPontos.trecho.inicio <= h.trecho.inicio)) {
    hora = Number(doisPontos.m[1]);
    minuto = Number(doisPontos.m[2]);
    if (!dentro(hora, minuto)) return invalida([doisPontos.trecho]);
    trechos = [doisPontos.trecho];
  } else if (h) {
    hora = Number(h.m[1]);
    minuto = Number(h.m[2] ?? 0);
    if (!dentro(hora, minuto)) return invalida([h.trecho]);
    trechos = [h.trecho];
  } else if (asNumero) {
    hora = Number(asNumero.m[1]);
    trechos = [asNumero.trecho];
    ambiguaSemPeriodo = true;
  } else {
    const so = achar(R_PERIODO);
    return so ? ok(PADRAO_DO_PERIODO[so.m[1]], 0, [so.trecho]) : null;
  }

  const periodo = achar(R_PERIODO, (m) => !trechos.some((t) => t.inicio < m.index + m[0].length && m.index < t.fim));
  if (periodo) {
    return ok(aplicarPeriodo(hora, periodo.m[1]), minuto, [...trechos, periodo.trecho]);
  }
  if (ambiguaSemPeriodo && hora >= 1 && hora <= 6) hora += 12;
  return ok(hora, minuto, trechos);
}
