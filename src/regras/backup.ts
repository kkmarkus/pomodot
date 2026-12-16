// O arquivo de backup: as linhas do banco em JSON. A validação recusa o arquivo inteiro antes
// de qualquer escrita, para restaurar nunca deixar o app pela metade.
import { deIso } from '../utils/datas';
import { ESTIMATIVA_MAXIMA } from './novaTarefa';

export const VERSAO_DO_BACKUP = 2; // versão do esquema do banco; um teste cobra quando mudar

export interface LinhaDeTarefa {
  id: number;
  titulo: string;
  prazo_data: string | null;
  prazo_hora: string | null;
  recorrencia: string | null;
  estimativa: number;
  estimativa_inicial: number | null;
  concluida_em: string | null;
  criada_em: string;
  excluida_em: string | null;
  origem_id: number | null;
}

export interface LinhaDeSessao {
  id: number;
  tarefa_id: number;
  fase: 'foco' | 'pausa_curta' | 'pausa_longa';
  estado: 'completa' | 'interrompida' | 'descartada';
  inicio: string;
  fim: string;
  duracao_planejada_seg: number;
  pausado_seg: number;
  focado_seg: number;
}

export interface DadosDoBackup {
  tarefas: LinhaDeTarefa[];
  sessoes: LinhaDeSessao[];
  preferencias: Record<string, string>;
}

export const montarBackup = (dados: DadosDoBackup, agora: Date): string =>
  JSON.stringify({ app: 'pomodot', versaoDoEsquema: VERSAO_DO_BACKUP, criadoEm: agora.toISOString(), ...dados });

export type BackupLido = { ok: true; dados: DadosDoBackup; criadoEm: string } | { ok: false; motivo: string };

type Objeto = Record<string, unknown>;
const ehObjeto = (v: unknown): v is Objeto => typeof v === 'object' && v !== null && !Array.isArray(v);
const texto = (v: unknown) => typeof v === 'string';
const inteiro = (v: unknown) => typeof v === 'number' && Number.isInteger(v) && v >= 0;
const ouNulo = (teste: (v: unknown) => boolean) => (v: unknown) => v === null || teste(v);
const umDe = (...opcoes: string[]) => (v: unknown) => typeof v === 'string' && opcoes.includes(v);
const data = (v: unknown) => typeof v === 'string' && !Number.isNaN(Date.parse(v));
// Dia de prazo: AAAA-MM-DD de um dia que existe (2026-02-31 não). `deIso` recusa o resto.
const diaDoPrazo = (v: unknown) => {
  if (typeof v !== 'string') return false;
  try {
    deIso(v);
    return true;
  } catch {
    return false;
  }
};
const horaDoPrazo = (v: unknown) => typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
// O teto da tela de estimativa: um valor maior não nasceu no app e quebraria a fileira de pontos.
const estimativa = (v: unknown) => inteiro(v) && (v as number) <= ESTIMATIVA_MAXIMA;
const recorrencia = (v: unknown) => {
  if (typeof v !== 'string') return false;
  try {
    const r: unknown = JSON.parse(v);
    return ehObjeto(r) && texto(r.frequencia);
  } catch {
    return false;
  }
};

const CAMPOS_DA_TAREFA: Record<keyof LinhaDeTarefa, (v: unknown) => boolean> = {
  id: inteiro,
  titulo: (v) => typeof v === 'string' && v.trim() !== '',
  prazo_data: ouNulo(diaDoPrazo),
  prazo_hora: ouNulo(horaDoPrazo),
  recorrencia: ouNulo(recorrencia),
  estimativa,
  estimativa_inicial: ouNulo(estimativa),
  concluida_em: ouNulo(data),
  criada_em: data,
  excluida_em: ouNulo(data),
  origem_id: ouNulo(inteiro),
};

const CAMPOS_DA_SESSAO: Record<keyof LinhaDeSessao, (v: unknown) => boolean> = {
  id: inteiro,
  tarefa_id: inteiro,
  fase: umDe('foco', 'pausa_curta', 'pausa_longa'),
  estado: umDe('completa', 'interrompida', 'descartada'),
  inicio: data,
  fim: data,
  duracao_planejada_seg: (v) => inteiro(v) && (v as number) > 0,
  pausado_seg: inteiro,
  focado_seg: inteiro,
};

const linhasValidas = (lista: unknown, campos: Record<string, (v: unknown) => boolean>): lista is Objeto[] =>
  Array.isArray(lista) &&
  lista.every((linha) => ehObjeto(linha) && Object.entries(campos).every(([nome, vale]) => vale(linha[nome]))) &&
  new Set(lista.map((linha) => (linha as Objeto).id)).size === lista.length;

export function lerBackup(conteudo: string): BackupLido {
  const recusar = (motivo: string): BackupLido => ({ ok: false, motivo });
  let arquivo: unknown;
  try {
    arquivo = JSON.parse(conteudo);
  } catch {
    return recusar('Este arquivo não é um backup do Pomodot.');
  }
  if (!ehObjeto(arquivo) || arquivo.app !== 'pomodot') return recusar('Este arquivo não é um backup do Pomodot.');
  const versao = arquivo.versaoDoEsquema;
  if (versao !== VERSAO_DO_BACKUP) {
    return recusar(typeof versao === 'number' && versao > VERSAO_DO_BACKUP
      ? 'Este backup é de uma versão mais nova do app. Atualize o app.'
      : 'Este backup é de uma versão que o app não lê.');
  }

  const { tarefas, sessoes, preferencias, criadoEm } = arquivo;
  const corrompido = 'O backup está incompleto ou corrompido.';
  if (!data(criadoEm) || !linhasValidas(tarefas, CAMPOS_DA_TAREFA) || !linhasValidas(sessoes, CAMPOS_DA_SESSAO)) return recusar(corrompido);
  if (!ehObjeto(preferencias) || !Object.values(preferencias).every(texto)) return recusar(corrompido);

  // O banco também recusa hora sem dia (CHECK); aqui a recusa vem antes de qualquer escrita.
  if (tarefas.some((t) => t.prazo_hora !== null && t.prazo_data === null)) return recusar(corrompido);

  const ids = new Set(tarefas.map((t) => t.id));
  const soltas = sessoes.some((s) => !ids.has(s.tarefa_id)) || tarefas.some((t) => t.origem_id !== null && !ids.has(t.origem_id));
  if (soltas) return recusar(corrompido);

  return { ok: true, criadoEm: criadoEm as string, dados: { tarefas, sessoes, preferencias } as unknown as DadosDoBackup };
}
