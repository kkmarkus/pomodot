import {
  diasNoMes, ehValida, proximaDataAnual, proximoDiaDaSemana, proximoDiaDoMes, somarDias, somarMeses,
  type Data, comparar, diaDaSemana,
} from '../../utils/datas';
import { buscar, type Trecho } from './trechos';
import { DIAS_SEMANA, FIM, INI, MESES, PADRAO_DIA, PADRAO_MES, PADRAO_QUANTIDADE, paraQuantidade } from './vocabulario';

export type ResultadoData =
  | { tipo: 'ok'; data: Data; trecho: Trecho; anoExplicito: boolean }
  | { tipo: 'invalida'; trecho: Trecho; sugestao: Data | null }
  | { tipo: 'invertida'; trecho: Trecho; sugestao: Data };

const R_DEPOIS_DE_AMANHA = new RegExp(`${INI}depois\\s+de\\s+amanha${FIM}`);
const R_AMANHA = new RegExp(`${INI}amanha${FIM}`);
const R_HOJE = new RegExp(`${INI}hoje${FIM}`);
const R_COMPLETA = new RegExp(`${INI}(?:dia\\s+)?(\\d{1,2})/(\\d{1,2})/(\\d{4}|\\d{2})${FIM}`);
const R_CURTA = new RegExp(`${INI}(?:dia\\s+)?(\\d{1,2})/(\\d{1,2})${FIM}(?!/)`);
// Só vale se a palavra depois de "de" for um mês: "reunião de clientes" não é data.
const R_EXTENSO = new RegExp(`${INI}(?:dia\\s+)?(\\d{1,2}|primeiro)[º°]?\\s+de\\s+(${PADRAO_MES})(?:\\s+de\\s+(\\d{4}))?${FIM}`);
const R_RELATIVA = new RegExp(`${INI}(?:em|daqui\\s+a|dentro\\s+de)\\s+(${PADRAO_QUANTIDADE})\\s+(dias?|semanas?|mes|meses)${FIM}`);
const R_FIM_DE_SEMANA = new RegExp(`${INI}(?:proximo\\s+)?fim\\s+de\\s+semana(?:\\s+que\\s+vem)?${FIM}`);
const R_SEMANA_QUE_VEM = new RegExp(`${INI}(?:semana\\s+que\\s+vem|proxima\\s+semana)${FIM}`);
const R_DIA_DO_MES = new RegExp(`${INI}dia\\s+(\\d{1,2}|primeiro)[º°]?${FIM}(?![/:])`);
// "segunda via" / "segunda opção" não são dias da semana.
const R_DIA_SEMANA = new RegExp(
  `${INI}(?:(proxim[oa])\\s+)?(${PADRAO_DIA})(?:-feira)?(?!\\s+(?:via|opcao|vez|chamada|mao|parte))${FIM}(?:\\s+que\\s+vem${FIM})?`,
);

const ultimoDiaDoMes = (mes: number, hoje: Data): Data => {
  let ano = hoje.ano;
  if (comparar({ ano, mes, dia: diasNoMes(ano, mes) }, hoje) < 0) ano += 1;
  return { ano, mes, dia: diasNoMes(ano, mes) };
};

// dd/mm, "20 de março" etc. Com ano: a data é exatamente a digitada (ou inválida).
// Sem ano: a próxima ocorrência (hoje conta). Inválida nunca é corrigida em silêncio:
// devolve a sugestão (último dia do mês) para o aviso.
function resolverDiaMes(dia: number, mes: number, ano: number | undefined, hoje: Data, trecho: Trecho): ResultadoData {
  const mesExiste = mes >= 1 && mes <= 12;
  if (ano !== undefined) {
    const data = { ano, mes, dia };
    if (ehValida(data)) return { tipo: 'ok', data, trecho, anoExplicito: true };
    const sugestao = mesExiste && dia >= 1 && dia <= 31 && ano >= 1900 && ano <= 2200 ? { ano, mes, dia: diasNoMes(ano, mes) } : null;
    return { tipo: 'invalida', trecho, sugestao };
  }
  if (!mesExiste || dia < 1 || dia > 31) return { tipo: 'invalida', trecho, sugestao: null };
  const data = proximaDataAnual(dia, mes, hoje);
  if (data) return { tipo: 'ok', data, trecho, anoExplicito: false };
  return { tipo: 'invalida', trecho, sugestao: ultimoDiaDoMes(mes, hoje) };
}

// "primeiro" é o único ordinal que se usa para dia do mês ("1º de março", "dia primeiro").
const numeroDoDia = (texto: string): number => (texto === 'primeiro' ? 1 : Number(texto));

export const anoDeDoisDigitos = (texto: string): number => (texto.length === 2 ? 2000 + Number(texto) : Number(texto));

// Testa do mais específico para o mais genérico: senão "amanhã" roubaria o
// casamento de "depois de amanhã". Só olha trechos que ninguém reconheceu ainda.
export function extrairData(n: string, hoje: Data, ocupados: readonly Trecho[]): ResultadoData | null {
  const relativo = (trecho: Trecho, data: Data): ResultadoData => ({ tipo: 'ok', data, trecho, anoExplicito: false });

  let a = buscar(n, R_DEPOIS_DE_AMANHA, ocupados);
  if (a) return relativo(a.trecho, somarDias(hoje, 2));
  if ((a = buscar(n, R_AMANHA, ocupados))) return relativo(a.trecho, somarDias(hoje, 1));
  if ((a = buscar(n, R_HOJE, ocupados))) return relativo(a.trecho, hoje);

  if ((a = buscar(n, R_COMPLETA, ocupados))) {
    return resolverDiaMes(Number(a.m[1]), Number(a.m[2]), anoDeDoisDigitos(a.m[3]), hoje, a.trecho);
  }
  if ((a = buscar(n, R_EXTENSO, ocupados))) {
    const ano = a.m[3] ? Number(a.m[3]) : undefined;
    return resolverDiaMes(numeroDoDia(a.m[1]), MESES[a.m[2]], ano, hoje, a.trecho);
  }
  if ((a = buscar(n, R_CURTA, ocupados))) {
    return resolverDiaMes(Number(a.m[1]), Number(a.m[2]), undefined, hoje, a.trecho);
  }

  if ((a = buscar(n, R_RELATIVA, ocupados))) {
    const quantidade = paraQuantidade(a.m[1]);
    const unidade = a.m[2];
    const data = unidade.startsWith('dia') ? somarDias(hoje, quantidade)
      : unidade.startsWith('semana') ? somarDias(hoje, quantidade * 7)
      : somarMeses(hoje, quantidade);
    return relativo(a.trecho, data);
  }

  if ((a = buscar(n, R_FIM_DE_SEMANA, ocupados))) {
    const queVem = /que vem|proximo/.test(a.m[0]);
    const domingo = diaDaSemana(hoje) === 0;
    // Domingo ainda é fim de semana: "fim de semana" = hoje; "que vem" = o próximo sábado.
    const sabadoDeReferencia = domingo ? somarDias(hoje, -1) : proximoDiaDaSemana(hoje, 6, true);
    const data = queVem ? somarDias(sabadoDeReferencia, 7) : domingo ? hoje : sabadoDeReferencia;
    return relativo(a.trecho, data);
  }
  if ((a = buscar(n, R_SEMANA_QUE_VEM, ocupados))) return relativo(a.trecho, somarDias(hoje, 7));

  a = buscar(n, R_DIA_DO_MES, ocupados, (m) => numeroDoDia(m[1]) >= 1 && numeroDoDia(m[1]) <= 31);
  if (a) {
    const data = proximoDiaDoMes(hoje, numeroDoDia(a.m[1]));
    if (data) return relativo(a.trecho, data);
  }

  if ((a = buscar(n, R_DIA_SEMANA, ocupados))) {
    const alvo = DIAS_SEMANA[a.m[2]];
    // "segunda" pode ser hoje; "próxima segunda" / "segunda que vem" nunca é.
    const pula = Boolean(a.m[1]) || /que vem/.test(a.m[0]);
    return relativo(a.trecho, proximoDiaDaSemana(hoje, alvo, !pula));
  }

  return null;
}
