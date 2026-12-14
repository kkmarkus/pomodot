// interpretar(): texto livre -> tarefas. Pipeline fixo, cada etapa em seu arquivo:
// normalizar -> separar linhas -> recorrência -> intervalo/data -> hora -> validar -> título.
// O parser só decide sozinho o que é certo; o resto vira aviso com sugestão, que a
// tela mostra no "ENTENDI ASSIM". Função pura: `agora` entra como parâmetro.
import {
  comparar, formatarDia, hojeDe, minutosDe, paraIso, somarDias, type Data,
} from '../../utils/datas';
import { proximaOcorrencia } from '../recorrencia';
import { extrairData, type ResultadoData } from './data';
import { extrairDuracao } from './duracao';
import { extrairHora } from './hora';
import { extrairIntervalo } from './intervalo';
import { normalizar, separarLinhas } from './normalizacao';
import { extrairRecorrenciaTexto } from './recorrenciaTexto';
import { estenderPrefixos, montarTitulo } from './titulo';
import type { Aviso, CampoDoTexto, Interpretacao, Marca, OpcoesInterpretacao, TarefaInterpretada, TipoMarca } from './tipos';
import type { Trecho } from './trechos';
import { PREFIXOS_DATA, PREFIXOS_HORA } from './vocabulario';

export type { Aviso, CampoDoTexto, Interpretacao, Marca, OpcoesInterpretacao, TarefaInterpretada } from './tipos';

const pad = (n: number) => String(n).padStart(2, '0');
const MINUTOS_POR_POMODORO_PADRAO = 30;
const AVISOS_DE_LEITURA = ['data_invalida', 'hora_invalida', 'intervalo_invertido'];

export function interpretar(texto: string, agora: Date, opcoes: OpcoesInterpretacao = {}): Interpretacao {
  const minutosPorPomodoro =
    opcoes.minutosPorPomodoro && opcoes.minutosPorPomodoro > 0 ? opcoes.minutosPorPomodoro : MINUTOS_POR_POMODORO_PADRAO;
  // NFC: um "ã" decomposto (a + til) ocuparia 2 posições e quebraria as marcas.
  const tarefas = separarLinhas(texto.normalize('NFC')).map(({ linha, inicio }) => interpretarLinha(linha, inicio, agora, minutosPorPomodoro));
  const naoEntendi =
    tarefas.length === 0 ||
    tarefas.some((t) => t.titulo === '' || t.avisos.some((a) => AVISOS_DE_LEITURA.includes(a.codigo)));
  return { tarefas, naoEntendi };
}

function interpretarLinha(linha: string, inicioNoTexto: number, agora: Date, minutosPorPomodoro: number): TarefaInterpretada {
  const hoje = hojeDe(agora);
  const minutoAgora = minutosDe(agora);
  const n = normalizar(linha);

  const ocupados: Trecho[] = []; // não podem ser lidos por outra etapa
  const removidos: Trecho[] = []; // saem do título
  const marcas: Marca[] = [];
  const avisos: Aviso[] = [];

  // `tipo` nulo = trecho que parecia data/hora mas era inválido: sai do título e
  // gera aviso, mas não aparece como "reconhecido".
  const trechos: TarefaInterpretada['trechos'] = [];
  const registrar = (campo: CampoDoTexto, trecho: Trecho, prefixos: readonly string[], tipo: TipoMarca | null) => {
    ocupados.push(trecho);
    const estendido = estenderPrefixos(n, trecho, prefixos, ocupados.slice(0, -1));
    removidos.push(estendido);
    trechos.push({ ...estendido, campo });
    if (tipo) marcas.push({ ...estendido, tipo });
  };

  // Marcador de lista: "-", "•", "*", "1.", "2)".
  const marcador = /^(?:[-•*]\s*|\d+[.)]\s+)/.exec(n);
  if (marcador) {
    const trecho = { inicio: 0, fim: marcador[0].length };
    ocupados.push(trecho);
    removidos.push(trecho);
  }

  const rec = extrairRecorrenciaTexto(n, hoje, ocupados);
  if (rec) registrar('recorrencia', rec.trecho, [], 'recorrencia');

  const dataLida: ResultadoData | null = extrairIntervalo(n, hoje, ocupados) ?? extrairData(n, hoje, ocupados);
  if (dataLida) registrar('data', dataLida.trecho, PREFIXOS_DATA, dataLida.tipo === 'ok' ? 'data' : null);

  // Duração ("estudar 2h") fica no título, é só destacada, e vira a estimativa. Vem antes
  // da hora para "2h" não ser lido como 02:00.
  const duracao = extrairDuracao(n, ocupados);
  if (duracao) {
    ocupados.push(duracao.trecho);
    marcas.push({ ...duracao.trecho, tipo: 'duracao' });
  }

  const horaLida = extrairHora(n, ocupados);
  if (horaLida) horaLida.trechos.forEach((t) => registrar('hora', t, PREFIXOS_HORA, horaLida.invalida ? null : 'hora'));

  const hora = horaLida && !horaLida.invalida ? horaLida : null;
  const minutoDaHora = hora ? hora.hora * 60 + hora.minuto : null;
  const textoHora = hora ? `${pad(hora.hora)}:${pad(hora.minuto)}` : null;
  const jaPassou = minutoDaHora !== null && minutoDaHora < minutoAgora;

  if (horaLida?.invalida) {
    avisos.push({ codigo: 'hora_invalida', mensagem: 'Essa hora não existe. Confira o horário.' });
  }

  let prazo: Data | null = null;
  let dataExplicita = false;
  if (dataLida?.tipo === 'ok') {
    prazo = dataLida.data;
    dataExplicita = true;
    if (dataLida.anoExplicito && comparar(prazo, hoje) < 0) {
      avisos.push({ codigo: 'data_passada', mensagem: `${formatarDia(prazo)} já passou.` });
    }
    // Com recorrência, a data digitada é o início ("toda terça a partir de 20/08"):
    // o prazo é a primeira ocorrência a partir dela, não a própria data.
    if (rec) prazo = proximaOcorrencia(rec.recorrencia, prazo);
  } else if (dataLida) {
    const sugestao = dataLida.sugestao
      ? { prazoData: paraIso(dataLida.sugestao), prazoHora: textoHora }
      : undefined;
    if (dataLida.tipo === 'invertida') {
      avisos.push({
        codigo: 'intervalo_invertido',
        mensagem: `O intervalo está de trás para frente. O prazo seria ${formatarDia(dataLida.sugestao)}?`,
        sugestao,
      });
    } else {
      avisos.push({
        codigo: 'data_invalida',
        mensagem: dataLida.sugestao ? `Essa data não existe. Quer ${formatarDia(dataLida.sugestao)}?` : 'Essa data não existe.',
        sugestao,
      });
    }
  }

  // Sem data digitada: recorrência vale a primeira ocorrência; hora sozinha vale hoje
  // (ou amanhã, se o horário já passou). Com data inválida não inventamos outra.
  if (!prazo && !dataLida) {
    if (rec) {
      prazo = proximaOcorrencia(rec.recorrencia, hoje);
      if (jaPassou && comparar(prazo, hoje) === 0) prazo = proximaOcorrencia(rec.recorrencia, somarDias(hoje, 1));
    } else if (hora) {
      prazo = jaPassou ? somarDias(hoje, 1) : hoje;
      if (jaPassou) {
        avisos.push({
          codigo: 'hora_ficou_para_amanha',
          mensagem: `${textoHora} de hoje já passou: ficou para amanhã.`,
          sugestao: { prazoData: paraIso(hoje), prazoHora: textoHora },
        });
      }
    }
  }

  if (dataExplicita && prazo && comparar(prazo, hoje) === 0 && jaPassou && textoHora) {
    avisos.push({
      codigo: 'horario_passado',
      mensagem: `${textoHora} de hoje já passou. Quer amanhã?`,
      sugestao: { prazoData: paraIso(somarDias(hoje, 1)), prazoHora: textoHora },
    });
  }

  marcas.sort((a, b) => a.inicio - b.inicio);
  return {
    linha,
    inicioNoTexto,
    titulo: montarTitulo(linha, removidos),
    prazoData: prazo ? paraIso(prazo) : null,
    // O banco só aceita hora junto com data.
    prazoHora: prazo ? textoHora : null,
    recorrencia: rec ? rec.recorrencia : null,
    estimativa: duracao ? Math.max(1, Math.ceil(duracao.minutos / minutosPorPomodoro)) : null,
    avisos,
    marcas,
    trechos,
  };
}
