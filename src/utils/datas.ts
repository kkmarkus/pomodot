// Datas de calendário como {ano, mes, dia}, sem hora nem fuso. O `new Date(a, m, d)`
// do JavaScript "transborda" em silêncio (31/04 vira 01/05); aqui uma data
// inexistente é detectada por ehValida() em vez de virar outra data.
export interface Data {
  ano: number;
  mes: number; // 1 a 12
  dia: number;
}

const pad = (n: number, tamanho = 2) => String(n).padStart(tamanho, '0');

export function diasNoMes(ano: number, mes: number): number {
  return new Date(Date.UTC(ano, mes, 0)).getUTCDate();
}

export function ehValida({ ano, mes, dia }: Data): boolean {
  if (![ano, mes, dia].every(Number.isInteger)) return false;
  // Faixa de anos: evita o Date.UTC tratar 0 a 99 como 1900+.
  if (ano < 1900 || ano > 2200 || mes < 1 || mes > 12 || dia < 1) return false;
  return dia <= diasNoMes(ano, mes);
}

export const paraIso = (d: Data): string => `${pad(d.ano, 4)}-${pad(d.mes)}-${pad(d.dia)}`;

export const formatarDia = (d: Data): string => `${pad(d.dia)}/${pad(d.mes)}/${pad(d.ano, 4)}`;

export const hojeDe = (agora: Date): Data => ({
  ano: agora.getFullYear(),
  mes: agora.getMonth() + 1,
  dia: agora.getDate(),
});

export const minutosDe = (agora: Date): number => agora.getHours() * 60 + agora.getMinutes();

export function comparar(a: Data, b: Data): number {
  return a.ano - b.ano || a.mes - b.mes || a.dia - b.dia;
}

// UTC nas contas para o horário de verão não deslocar o dia.
export function somarDias(d: Data, n: number): Data {
  const t = new Date(Date.UTC(d.ano, d.mes - 1, d.dia + n));
  return { ano: t.getUTCFullYear(), mes: t.getUTCMonth() + 1, dia: t.getUTCDate() };
}

// 31/01 + 1 mês = 28/02 (ou 29): o dia é limitado ao tamanho do mês de destino.
export function somarMeses(d: Data, n: number): Data {
  const total = d.ano * 12 + (d.mes - 1) + n;
  const ano = Math.floor(total / 12);
  const mes = (total % 12) + 1;
  return { ano, mes, dia: Math.min(d.dia, diasNoMes(ano, mes)) };
}

// 0 = domingo ... 6 = sábado, igual ao getDay().
export function diaDaSemana(d: Data): number {
  return new Date(Date.UTC(d.ano, d.mes - 1, d.dia)).getUTCDay();
}

export function proximoDiaDaSemana(aPartirDe: Data, alvo: number, incluirHoje: boolean): Data {
  let diferenca = (alvo - diaDaSemana(aPartirDe) + 7) % 7;
  if (diferenca === 0 && !incluirHoje) diferenca = 7;
  return somarDias(aPartirDe, diferenca);
}

// Próximo dia `dia` do mês (hoje conta). Meses sem esse dia são pulados:
// "dia 31" em abril cai em 31/05, não em 01/05.
export function proximoDiaDoMes(aPartirDe: Data, dia: number): Data | null {
  for (let i = 0; i < 24; i++) {
    const m = somarMeses({ ano: aPartirDe.ano, mes: aPartirDe.mes, dia: 1 }, i);
    if (dia <= diasNoMes(m.ano, m.mes) && (i > 0 || dia >= aPartirDe.dia)) {
      return { ano: m.ano, mes: m.mes, dia };
    }
  }
  return null;
}

// Próximo dia `dia` do mês para recorrência mensal (hoje conta). Mês sem esse dia usa o último dia
// dele: "todo dia 31" cai em 28/02, 29/02 nos bissextos, 30/04. Sempre acha uma data.
export function proximoDiaDoMesOuUltimo(aPartirDe: Data, dia: number): Data {
  for (let i = 0; i < 2; i++) {
    const m = somarMeses({ ano: aPartirDe.ano, mes: aPartirDe.mes, dia: 1 }, i);
    const d = Math.min(dia, diasNoMes(m.ano, m.mes));
    if (i > 0 || d >= aPartirDe.dia) return { ano: m.ano, mes: m.mes, dia: d };
  }
  throw new Error('inalcançável: o mês seguinte sempre tem um dia candidato');
}

// Próxima vez que dia/mes acontece (hoje conta). Procura até 8 anos à frente
// para achar o próximo 29/02; devolve null se a data nunca existe (31/04).
export function proximaDataAnual(dia: number, mes: number, hoje: Data): Data | null {
  for (let k = 0; k <= 8; k++) {
    const d = { ano: hoje.ano + k, mes, dia };
    if (ehValida(d) && comparar(d, hoje) >= 0) return d;
  }
  return null;
}

// n-ésimo `diaSemana` do mês (n = 1 a 5), ou o último (n = -1). Null quando não existe:
// a 5ª segunda de um mês que só tem 4.
export function enesimoDiaDaSemana(ano: number, mes: number, n: number, diaSemana: number): Data | null {
  const total = diasNoMes(ano, mes);
  if (n === -1) {
    const recuo = (diaDaSemana({ ano, mes, dia: total }) - diaSemana + 7) % 7;
    return { ano, mes, dia: total - recuo };
  }
  const primeiro = 1 + ((diaSemana - diaDaSemana({ ano, mes, dia: 1 }) + 7) % 7);
  const dia = primeiro + (n - 1) * 7;
  return dia <= total ? { ano, mes, dia } : null;
}

export function deIso(iso: string): Data {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  const data = m ? { ano: Number(m[1]), mes: Number(m[2]), dia: Number(m[3]) } : null;
  if (!data || !ehValida(data)) throw new Error(`Data inválida: ${iso}`);
  return data;
}

// Um instante guardado em UTC (ex.: concluida_em) vira o dia que o usuário viu no aparelho.
export function dataLocalDe(instanteIso: string): Data {
  const d = new Date(instanteIso);
  return { ano: d.getFullYear(), mes: d.getMonth() + 1, dia: d.getDate() };
}

export const horaDe = (d: Date): string => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

// Mês para o calendário, de domingo a sábado; null = casa vazia. São sempre 6 semanas (o máximo
// que um mês ocupa), para o quadro não mudar de altura de um mês para outro.
export function gradeDoMes(ano: number, mes: number): (Data | null)[][] {
  const vazias = diaDaSemana({ ano, mes, dia: 1 });
  const casas: (Data | null)[] = [
    ...Array<null>(vazias).fill(null),
    ...Array.from({ length: diasNoMes(ano, mes) }, (_, i) => ({ ano, mes, dia: i + 1 })),
  ];
  while (casas.length < 42) casas.push(null);
  return Array.from({ length: 6 }, (_, i) => casas.slice(i * 7, i * 7 + 7));
}
