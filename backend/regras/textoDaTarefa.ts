// Edições feitas nos cards vão para o texto digitado: o texto continua sendo a única fonte,
// e o parser relê o resultado. Funções puras.
import { deIso, hojeDe, horaDe, paraIso, somarDias } from '../utils/datas';
import { interpretar, type CampoDoTexto, type TarefaInterpretada } from './parser';
import { proximaOcorrencia, type Recorrencia } from './recorrencia';

// Ausente = não mudar; null = tirar.
export interface Mudanca {
  data?: string | null;
  hora?: string | null;
  recorrencia?: Recorrencia | null;
}

export const AVISOS_DE_DATA = ['data_invalida', 'intervalo_invertido', 'data_passada'];
const AVISOS_DE_LEITURA = ['data_invalida', 'intervalo_invertido', 'hora_invalida'];

const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const ORDINAIS: Record<number, string> = { 1: 'primeir', 2: 'segund', 3: 'terceir', 4: 'quart', [-1]: 'últim' };

// A frase que o parser lê de volta como esta repetição.
export function fraseDaRecorrencia(r: Recorrencia): string {
  if (r.frequencia === 'mensal') return `todo dia ${r.diaDoMes}`;
  const genero = (dia: number) => (dia === 0 || dia === 6 ? 'o' : 'a');
  if (r.frequencia === 'nesimo') return `tod${genero(r.dia)} ${ORDINAIS[r.n]}${genero(r.dia)} ${DIAS[r.dia]} do mês`;
  // "todos os dias", e não "todo dia": seguido de um número, viraria dia do mês.
  if (r.dias.length === 7) return 'todos os dias';
  const nomes = r.dias.map((d) => DIAS[d]);
  const lista = nomes.length === 1 ? nomes[0] : `${nomes.slice(0, -1).join(', ')} e ${nomes.at(-1)}`;
  return `tod${genero(r.dias[0])} ${lista}`;
}

// Troca os trechos de cada campo pela frase nova ('' apaga, null mantém). Sem trecho, a frase
// vai para o fim da linha. Só a linha lida é mexida.
function reescrever(texto: string, lida: TarefaInterpretada, frases: Record<CampoDoTexto, string | null>): string {
  const trocas: { inicio: number; fim: number; por: string }[] = [];
  const noFim: string[] = [];
  for (const campo of ['recorrencia', 'data', 'hora'] as const) {
    const frase = frases[campo];
    if (frase === null) continue;
    const trechos = lida.trechos.filter((t) => t.campo === campo).sort((a, b) => a.inicio - b.inicio);
    trechos.forEach((t, i) => trocas.push({ inicio: t.inicio, fim: t.fim, por: i === 0 ? frase : '' }));
    if (!trechos.length && frase) noFim.push(frase);
  }
  let linha = lida.linha;
  for (const t of trocas.sort((a, b) => b.inicio - a.inicio)) linha = linha.slice(0, t.inicio) + t.por + linha.slice(t.fim);
  linha = [linha, ...noFim].join(' ').replace(/[ \t]{2,}/g, ' ').trim();

  const original = texto.normalize('NFC');
  return original.slice(0, lida.inicioNoTexto) + linha + original.slice(lida.inicioNoTexto + lida.linha.length);
}

// Texto novo com a mudança aplicada, conferido relendo com o parser. null = não há como
// escrever sem mudar outra coisa junto; quem chama avisa a pessoa.
export function escreverNoTexto(texto: string, lida: TarefaInterpretada, mudanca: Mudanca, agora: Date): string | null {
  const semPrazo = mudanca.data === null; // sem data não há hora nem repetição
  const hora = semPrazo ? null : mudanca.hora;
  const recorrencia = semPrazo ? null : mudanca.recorrencia;
  const horaFinal = hora !== undefined ? hora : lida.prazoHora;
  const recFinal = recorrencia !== undefined ? recorrencia : lida.recorrencia;

  const hoje = hojeDe(agora);
  const amanha = somarDias(hoje, 1);
  // Como no parser: só a hora, já passada, vale para amanhã.
  const aPartirDeHoje = horaFinal && horaFinal < horaDe(agora) ? amanha : hoje;
  const escreveuData = lida.trechos.some((t) => t.campo === 'data');
  const dataPendente = !lida.prazoData && lida.avisos.some((a) => AVISOS_DE_DATA.includes(a.codigo));

  // undefined = o que o parser disser está certo.
  let data: string | null | undefined;
  if (mudanca.data !== undefined) {
    data = mudanca.data && recFinal ? paraIso(proximaOcorrencia(recFinal, deIso(mudanca.data))) : mudanca.data;
  } else if (dataPendente) {
    data = null;
  } else if (recorrencia) {
    // Uma data escrita é o começo e fica; o parser calcula a ocorrência a partir dela.
    data = escreveuData ? undefined : paraIso(proximaOcorrencia(recorrencia, aPartirDeHoje));
  } else if (recorrencia === null) {
    data = lida.prazoData; // o dia que o card mostrava continua
  } else if (lida.recorrencia) {
    data = escreveuData ? lida.prazoData : undefined;
  } else if (escreveuData || !hora) {
    data = lida.prazoData; // tirar a hora não tira o dia
  } else {
    data = paraIso(aPartirDeHoje);
  }

  const frasesDeData: (string | null)[] = [null];
  if (data === null) {
    if (mudanca.data === null) frasesDeData.splice(0, 1, '');
  } else {
    const dia = mudanca.data ?? data;
    const frases: string[] = [];
    if (dia) {
      const [a, m, d] = dia.split('-');
      const inicio = recFinal ? 'a partir de ' : '';
      if (!recFinal && dia === paraIso(hoje)) frases.push('hoje');
      if (!recFinal && dia === paraIso(amanha)) frases.push('amanhã');
      frases.push(`${inicio}${d}/${m}`, `${inicio}${d}/${m}/${a}`);
    }
    // Sem data escrita, tenta primeiro não escrever nenhuma ("às 19h" já quer dizer hoje).
    if (escreveuData) frasesDeData.push(...frases, '');
    else frasesDeData.push('', ...frases);
  }

  const fraseDaHora = hora === undefined ? null : hora === null ? '' : `às ${hora}`;
  const fraseDaRec = recorrencia === undefined ? null : recorrencia === null ? '' : fraseDaRecorrencia(recorrencia);

  // Um erro de leitura só pode sumir do campo que está sendo editado.
  const errosQueFicam = lida.avisos
    .map((a) => a.codigo)
    .filter((c) => AVISOS_DE_LEITURA.includes(c))
    .filter((c) => !(c === 'hora_invalida' ? hora !== undefined : mudanca.data !== undefined));

  // Primeiro sem criar aviso novo ("amanhã às 08:00" em vez de só "às 08:00"); depois, como der.
  const avisosDeAntes = new Set<string>(lida.avisos.map((a) => a.codigo));
  for (const aceitaAvisoNovo of [false, true]) {
    for (const fraseDeData of frasesDeData) {
      const novo = reescrever(texto, lida, { data: fraseDeData, hora: fraseDaHora, recorrencia: fraseDaRec });
      const relida = interpretar(novo, agora).tarefas.find((t) => t.inicioNoTexto === lida.inicioNoTexto);
      if (!relida || relida.titulo !== lida.titulo) continue;
      if (!aceitaAvisoNovo && relida.avisos.some((a) => !avisosDeAntes.has(a.codigo))) continue;
      const erros = relida.avisos.map((a) => a.codigo).filter((c) => AVISOS_DE_LEITURA.includes(c));
      if (erros.join() !== errosQueFicam.join()) continue;
      if (data !== undefined && relida.prazoData !== data) continue;
      // Sem um dia o parser não guarda a hora; ela continua escrita e volta quando houver data.
      if (relida.prazoData && hora !== undefined && relida.prazoHora !== hora) continue;
      if (relida.prazoData && hora === undefined && lida.prazoData && relida.prazoHora !== lida.prazoHora) continue;
      if (JSON.stringify(relida.recorrencia) !== JSON.stringify(recFinal)) continue;
      return novo;
    }
  }
  return null;
}
