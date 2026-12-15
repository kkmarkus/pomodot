// Regras da lista de tarefas: funções puras, sem React e sem banco. A tela só chama
// estas funções; `agora` entra como parâmetro para os testes não esperarem o relógio.
import { comparar, dataLocalDe, deIso, diaDaSemana, hojeDe, paraIso, somarDias, type Data } from '../utils/datas';
import { proximaOcorrencia, type Recorrencia } from './recorrencia';

// Só o que as regras leem: qualquer tarefa do banco serve, sem a regra depender de `dados`.
export interface TarefaDaLista {
  id: number;
  titulo: string;
  prazoData: string | null;
  prazoHora: string | null;
  recorrencia: Recorrencia | null;
  estimativa: number;
  concluidaEm: string | null;
}

export type Filtro = 'todas' | 'hoje' | 'proximas' | 'semPrazo' | 'atrasadas' | 'concluidas';

export const FILTROS: { chave: Filtro; rotulo: string }[] = [
  { chave: 'todas', rotulo: 'TODAS' },
  { chave: 'hoje', rotulo: 'HOJE' },
  { chave: 'proximas', rotulo: 'PRÓXIMAS' },
  { chave: 'semPrazo', rotulo: 'SEM PRAZO' },
  { chave: 'atrasadas', rotulo: 'ATRASADAS' },
  { chave: 'concluidas', rotulo: 'CONCLUÍDAS' },
];

const JANELA_DAS_CONCLUIDAS_MS = 72 * 3600 * 1000;

// Concluídas somem da lista depois de 72h; os dados ficam e as estatísticas não mudam.
export const desdeConcluidas = (agora: Date): string => new Date(agora.getTime() - JANELA_DAS_CONCLUIDAS_MS).toISOString();

export const ehLembrete = (t: Pick<TarefaDaLista, 'estimativa'>): boolean => t.estimativa === 0;

// Atrasada é por dia, não por hora: "hoje às 8h" já passou, mas não está atrasada.
const estaAtrasada = (t: TarefaDaLista, hojeIso: string) => t.concluidaEm === null && t.prazoData !== null && t.prazoData < hojeIso;

const SEM_HORA = '99:99';
const porHoraDoDia = <T extends TarefaDaLista>(a: T, b: T) => (a.prazoHora ?? SEM_HORA).localeCompare(b.prazoHora ?? SEM_HORA) || a.id - b.id;
const porDataEHora = <T extends TarefaDaLista>(a: T, b: T) => (a.prazoData ?? '').localeCompare(b.prazoData ?? '') || porHoraDoDia(a, b);

export interface Grupos<T extends TarefaDaLista = TarefaDaLista> {
  hoje: T[]; // hoje + atrasadas, como na demo (a etiqueta ATRASADA as destaca)
  proximos: T[];
  semPrazo: T[];
  atrasadas: T[];
  concluidas: T[];
}

export function agruparTarefas<T extends TarefaDaLista>(tarefas: T[], agora: Date): Grupos<T> {
  const hojeIso = paraIso(hojeDe(agora));
  const pendentes = tarefas.filter((t) => t.concluidaEm === null);
  return {
    hoje: pendentes.filter((t) => t.prazoData !== null && t.prazoData <= hojeIso).sort(porHoraDoDia),
    proximos: pendentes.filter((t) => t.prazoData !== null && t.prazoData > hojeIso).sort(porDataEHora),
    semPrazo: pendentes.filter((t) => t.prazoData === null).sort((a, b) => a.id - b.id),
    atrasadas: pendentes.filter((t) => estaAtrasada(t, hojeIso)).sort(porDataEHora),
    concluidas: tarefas.filter((t) => t.concluidaEm !== null).sort((a, b) => b.concluidaEm!.localeCompare(a.concluidaEm!)),
  };
}

export const atrasada = (t: TarefaDaLista, agora: Date): boolean => estaAtrasada(t, paraIso(hojeDe(agora)));

// Quem pode receber um foco, na ordem em que aparece para escolher. Lembretes ficam de fora.
export function tarefasParaFoco<T extends TarefaDaLista>(tarefas: T[], agora: Date): T[] {
  const g = agruparTarefas(tarefas, agora);
  return [...g.hoje, ...g.proximos, ...g.semPrazo].filter((t) => !ehLembrete(t));
}

type ChaveDoGrupo = keyof Grupos;
const TITULOS: Record<ChaveDoGrupo, string> = {
  hoje: 'HOJE',
  proximos: 'PRÓXIMOS DIAS',
  semPrazo: 'SEM PRAZO',
  atrasadas: 'ATRASADAS',
  concluidas: 'CONCLUÍDAS',
};
const GRUPOS_DO_FILTRO: Record<Filtro, ChaveDoGrupo[]> = {
  todas: ['hoje', 'proximos', 'semPrazo'],
  hoje: ['hoje'],
  proximas: ['proximos'],
  semPrazo: ['semPrazo'],
  atrasadas: ['atrasadas'],
  concluidas: ['concluidas'],
};

export function secoesDoFiltro<T extends TarefaDaLista>(grupos: Grupos<T>, filtro: Filtro) {
  return GRUPOS_DO_FILTRO[filtro].map((chave) => ({ chave, titulo: TITULOS[chave], tarefas: grupos[chave] }));
}

const VAZIO: Record<Filtro, string> = {
  todas: '',
  hoje: 'Nada para hoje.',
  proximas: 'Nada nos próximos dias.',
  semPrazo: 'Tudo tem prazo.',
  atrasadas: 'Nada atrasado. Bom sinal.',
  concluidas: 'Nenhuma tarefa concluída nas últimas 72h.',
};
export const mensagemVazia = (filtro: Filtro): string => VAZIO[filtro];

// "Feitas hoje" = prazo hoje + atrasadas + concluídas hoje. Recebe pendentes e concluídas recentes.
export function contagemDeHoje(tarefas: TarefaDaLista[], agora: Date): { feitas: number; total: number } {
  const hojeIso = paraIso(hojeDe(agora));
  const doDia = tarefas.filter(
    (t) =>
      (t.concluidaEm === null && t.prazoData !== null && t.prazoData <= hojeIso) ||
      (t.concluidaEm !== null && paraIso(dataLocalDe(t.concluidaEm)) === hojeIso) ||
      t.prazoData === hojeIso,
  );
  return { feitas: doDia.filter((t) => t.concluidaEm !== null).length, total: doDia.length };
}

// ---- pontos de progresso ----

const MAX_PONTOS = 8;
export type EstadoDoPonto = 'feito' | 'vazio' | 'extra';

// Uma fileira com no máximo 8 pontos. Acima disso, 7 pontos e "+N" no lugar do resto; o
// número exato fica no contador (ex.: 13/3). `extra` = sessões além do estimado.
export function modeloDePontos(estimativa: number, feitas: number): { pontos: EstadoDoPonto[]; excedente: number } {
  const total = Math.max(estimativa, feitas);
  const visiveis = total > MAX_PONTOS ? MAX_PONTOS - 1 : total;
  const pontos = Array.from({ length: visiveis }, (_, i): EstadoDoPonto =>
    i < Math.min(feitas, estimativa) ? 'feito' : i < estimativa ? 'vazio' : 'extra',
  );
  return { pontos, excedente: total - visiveis };
}

export interface SessaoParaContar {
  tarefaId: number;
  fase: string;
  estado: string;
  focadoSeg: number | null;
}

const MINIMO_QUE_CONTA_SEG = 5 * 60;

// Só foco com pelo menos 5 min conta como pomodoro da tarefa (o tempo focado, esse, é sempre registrado).
export const sessaoContaNaTarefa = (s: SessaoParaContar): boolean =>
  s.fase === 'foco' && s.estado !== 'descartada' && (s.focadoSeg ?? 0) >= MINIMO_QUE_CONTA_SEG;

export function contarSessoesPorTarefa(sessoes: SessaoParaContar[]): Map<number, number> {
  const mapa = new Map<number, number>();
  for (const s of sessoes) if (sessaoContaNaTarefa(s)) mapa.set(s.tarefaId, (mapa.get(s.tarefaId) ?? 0) + 1);
  return mapa;
}

// ---- texto do prazo ----

const NOMES_DOS_DIAS = ['DOMINGO', 'SEGUNDA', 'TERÇA', 'QUARTA', 'QUINTA', 'SEXTA', 'SÁBADO'];
export const DIAS_CURTOS = ['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB'];
export const MESES_CURTOS = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];
const ORDINAIS: Record<number, string> = { 1: 'PRIMEIRA', 2: 'SEGUNDA', 3: 'TERCEIRA', 4: 'QUARTA', 5: 'QUINTA', [-1]: 'ÚLTIMA' };

const listaComE = (itens: string[]) => (itens.length < 2 ? itens.join('') : `${itens.slice(0, -1).join(', ')} E ${itens[itens.length - 1]}`);

export function textoDaRecorrencia(r: Recorrencia): string {
  if (r.frequencia === 'mensal') return `TODO DIA ${r.diaDoMes}`;
  if (r.frequencia === 'nesimo') return `${ORDINAIS[r.n]} ${NOMES_DOS_DIAS[r.dia]} DO MÊS`;
  if (r.dias.length === 7) return 'TODO DIA';
  if (r.dias.length === 1) return `${r.dias[0] === 0 || r.dias[0] === 6 ? 'TODO' : 'TODA'} ${NOMES_DOS_DIAS[r.dias[0]]}`;
  return `TODA SEMANA: ${listaComE(r.dias.map((d) => DIAS_CURTOS[d]))}`;
}

// A recorrência vale mais que a data do prazo (que é só a próxima ocorrência). A hora vai
// separada porque a tela a mostra com o sininho.
export function descricaoDoPrazo(t: Pick<TarefaDaLista, 'prazoData' | 'prazoHora' | 'recorrencia'>, hoje: Data): { texto: string; hora: string | null } {
  if (t.recorrencia) return { texto: textoDaRecorrencia(t.recorrencia), hora: t.prazoHora };
  if (!t.prazoData) return { texto: '—', hora: t.prazoHora };
  if (t.prazoData === paraIso(hoje)) return { texto: 'HOJE', hora: t.prazoHora };
  const d = deIso(t.prazoData);
  return { texto: `${DIAS_CURTOS[diaDaSemana(d)]} ${d.dia} ${MESES_CURTOS[d.mes - 1]}`, hora: t.prazoHora };
}

// ---- concluir tarefa recorrente ----

// A próxima ocorrência conta a partir do dia seguinte ao MAIOR entre o prazo e hoje: concluída
// atrasada não gera uma data que já passou, e concluída adiantada não duplica a ocorrência.
export function proximaAoConcluir(t: TarefaDaLista, hoje: Data) {
  if (!t.recorrencia) return null;
  const prazo = t.prazoData ? deIso(t.prazoData) : hoje;
  const base = comparar(prazo, hoje) >= 0 ? prazo : hoje;
  return {
    titulo: t.titulo,
    prazoData: paraIso(proximaOcorrencia(t.recorrencia, somarDias(base, 1))),
    prazoHora: t.prazoHora,
    estimativa: t.estimativa,
    recorrencia: t.recorrencia,
  };
}

export function tempoDesde(instanteIso: string, agora: Date): string {
  const horas = Math.floor((agora.getTime() - Date.parse(instanteIso)) / 3600000);
  return horas < 1 ? 'AGORA HÁ POUCO' : horas < 24 ? `HÁ ${horas}H` : `HÁ ${Math.floor(horas / 24)}D`;
}
