import { comparar, ehValida, type Data } from '../../utils/datas';
import { anoDeDoisDigitos, type ResultadoData } from './data';
import { buscar, type Trecho } from './trechos';
import { FIM, INI, MESES, PADRAO_MES } from './vocabulario';

const LADO = '(\\d{1,2}(?:/\\d{1,2}(?:/(?:\\d{4}|\\d{2}))?)?)';
// "de 10 a 15/08", "do dia 3 ao dia 5", "entre 10 e 12 de agosto de 2027", "20/07 a 25/07"
const R_INTERVALO = new RegExp(
  `${INI}(?:(do\\s+dia\\s+|de\\s+|entre\\s+))?${LADO}\\s+(?:ao\\s+dia\\s+|ate\\s+(?:o\\s+dia\\s+)?|a\\s+|e\\s+)${LADO}` +
    `(?:\\s+de\\s+(${PADRAO_MES})(?:\\s+de\\s+(\\d{4}))?)?${FIM}`,
);

interface Lado { dia: number; mes?: number; ano?: number }

function lerLado(texto: string): Lado {
  const [dia, mes, ano] = texto.split('/');
  return { dia: Number(dia), mes: mes ? Number(mes) : undefined, ano: ano ? anoDeDoisDigitos(ano) : undefined };
}

// O prazo de um intervalo é a data final (regra do plano). O início só serve para
// conferir a ordem e para decidir o ano.
export function extrairIntervalo(n: string, hoje: Data, ocupados: readonly Trecho[]): ResultadoData | null {
  const achado = buscar(n, R_INTERVALO, ocupados, (m) => {
    // Sem "de/do dia/entre" na frente, só vale se os dois lados forem dd/mm completos.
    return m[1] !== undefined || (m[2].includes('/') && m[3].includes('/'));
  });
  if (!achado) return null;
  const { m, trecho } = achado;

  const inicio = lerLado(m[2]);
  const fim = lerLado(m[3]);
  const mesExtenso = m[4] ? MESES[m[4]] : undefined;
  const anoExtenso = m[5] ? Number(m[5]) : undefined;

  // Um lado sem barra herda o mês/ano do outro lado ou do mês por extenso.
  const mesComum = inicio.mes ?? fim.mes ?? mesExtenso;
  if (mesComum === undefined) return null; // "de 10 a 15" sozinho não é data (pode ser "10 a 15 pessoas")
  const anoDado = inicio.ano ?? fim.ano ?? anoExtenso;
  const anoExplicito = anoDado !== undefined;
  const ano = anoDado ?? hoje.ano;

  let dI: Data = { ano, mes: inicio.mes ?? mesComum, dia: inicio.dia };
  let dF: Data = { ano, mes: fim.mes ?? mesComum, dia: fim.dia };

  if (!ehValida(dI) || !ehValida(dF)) return { tipo: 'invalida', trecho, sugestao: null };

  // "de 28/12 a 03/01" atravessa o réveillon: o fim cai no ano seguinte.
  if (!anoExplicito && dF.mes < dI.mes) dF = { ...dF, ano: ano + 1 };
  if (comparar(dI, dF) > 0) return { tipo: 'invertida', trecho, sugestao: dI };

  // Sem ano e já passou: o intervalo inteiro vai para o ano seguinte (os dois lados juntos).
  if (!anoExplicito && comparar(dF, hoje) < 0) {
    dI = { ...dI, ano: dI.ano + 1 };
    dF = { ...dF, ano: dF.ano + 1 };
    if (!ehValida(dI) || !ehValida(dF)) return { tipo: 'invalida', trecho, sugestao: null };
  }
  return { tipo: 'ok', data: dF, trecho, anoExplicito };
}

