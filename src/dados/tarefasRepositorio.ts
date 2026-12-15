import { lerRecorrencia, type Recorrencia } from '../regras/recorrencia';
import type { Banco } from './banco';

export interface Tarefa {
  id: number;
  titulo: string;
  prazoData: string | null; // AAAA-MM-DD, horário de parede (sem fuso)
  prazoHora: string | null; // HH:MM
  recorrencia: Recorrencia | null;
  estimativa: number; // 0 = lembrete
  estimativaInicial: number | null; // fixada pelo banco no primeiro foco; null = ainda sem foco
  concluidaEm: string | null; // instantes em ISO 8601 UTC
  criadaEm: string;
  excluidaEm: string | null;
  origemId: number | null;
}

export interface DadosTarefa {
  titulo: string;
  prazoData?: string | null;
  prazoHora?: string | null;
  recorrencia?: Recorrencia | null;
  estimativa?: number;
}

interface Linha {
  id: number; titulo: string; prazo_data: string | null; prazo_hora: string | null;
  recorrencia: string | null; estimativa: number; concluida_em: string | null;
  estimativa_inicial: number | null;
  criada_em: string; excluida_em: string | null; origem_id: number | null;
}

const paraTarefa = (l: Linha): Tarefa => ({
  id: l.id,
  titulo: l.titulo,
  prazoData: l.prazo_data,
  prazoHora: l.prazo_hora,
  recorrencia: lerRecorrencia(l.recorrencia),
  estimativa: l.estimativa,
  estimativaInicial: l.estimativa_inicial,
  concluidaEm: l.concluida_em,
  criadaEm: l.criada_em,
  excluidaEm: l.excluida_em,
  origemId: l.origem_id,
});

const COLUNAS = 'titulo, prazo_data, prazo_hora, recorrencia, estimativa, criada_em, origem_id';

export function criarTarefasRepositorio(banco: Banco) {
  const inserir = (d: DadosTarefa, agora: string, origemId: number | null, sufixo = '') =>
    banco.runAsync(
      `INSERT INTO tarefas (${COLUNAS}) VALUES (?, ?, ?, ?, ?, ?, ?) ${sufixo}`,
      d.titulo,
      d.prazoData ?? null,
      d.prazoHora ?? null,
      d.recorrencia ? JSON.stringify(d.recorrencia) : null,
      d.estimativa ?? 1,
      agora,
      origemId,
    );

  const buscarPorId = async (id: number) => {
    const l = await banco.getFirstAsync<Linha>('SELECT * FROM tarefas WHERE id = ?', id);
    return l ? paraTarefa(l) : null;
  };

  const marcar = async (coluna: 'concluida_em' | 'excluida_em', id: number, valor: string | null) => {
    const r = await banco.runAsync(`UPDATE tarefas SET ${coluna} = ? WHERE id = ?`, valor, id);
    if (r.changes === 0) throw new Error(`Tarefa ${id} não encontrada`);
  };

  return {
    buscarPorId,

    async criar(dados: DadosTarefa, agora: string): Promise<Tarefa> {
      const r = await inserir(dados, agora, null);
      return (await buscarPorId(r.lastInsertRowId))!;
    },

    // Tudo ou nada: "SALVAR 4 TAREFAS" não pode deixar metade salva.
    async criarVarias(varias: DadosTarefa[], agora: string): Promise<void> {
      await banco.withTransactionAsync(async () => {
        for (const d of varias) await inserir(d, agora, null);
      });
    },

    // Pendentes + concluídas a partir de `incluirConcluidasDesde` (o filtro das 72h
    // é só uma consulta: os dados concluídos continuam no banco). Excluídas nunca vêm.
    async listar(opcoes: { incluirConcluidasDesde?: string } = {}): Promise<Tarefa[]> {
      const linhas = await banco.getAllAsync<Linha>(
        `SELECT * FROM tarefas WHERE excluida_em IS NULL
           AND (concluida_em IS NULL OR concluida_em >= ?) ORDER BY id`,
        opcoes.incluirConcluidasDesde ?? '9999',
      );
      return linhas.map(paraTarefa);
    },

    // Para as estatísticas: o tempo de tarefa excluída ou concluída há muito continua contando.
    async listarTodas(): Promise<Tarefa[]> {
      return (await banco.getAllAsync<Linha>('SELECT * FROM tarefas ORDER BY id')).map(paraTarefa);
    },

    async atualizar(id: number, d: DadosTarefa): Promise<void> {
      const r = await banco.runAsync(
        `UPDATE tarefas SET titulo = ?, prazo_data = ?, prazo_hora = ?, recorrencia = ?, estimativa = ?
           WHERE id = ?`,
        d.titulo,
        d.prazoData ?? null,
        d.prazoHora ?? null,
        d.recorrencia ? JSON.stringify(d.recorrencia) : null,
        d.estimativa ?? 1,
        id,
      );
      if (r.changes === 0) throw new Error(`Tarefa ${id} não encontrada`);
    },

    // `proxima` já vem calculada pela regra de recorrência; aqui só gravamos, na mesma
    // transação. O índice de origem_id faz reabrir + concluir de novo não duplicar.
    async concluir(id: number, agora: string, proxima?: DadosTarefa): Promise<void> {
      await banco.withTransactionAsync(async () => {
        await marcar('concluida_em', id, agora);
        if (proxima) {
          await inserir(
            proxima,
            agora,
            id,
            'ON CONFLICT (origem_id) WHERE origem_id IS NOT NULL AND excluida_em IS NULL DO NOTHING',
          );
        }
      });
    },

    reabrir: (id: number) => marcar('concluida_em', id, null),

    // DESFAZER logo após concluir: reabre e apaga a próxima ocorrência que a conclusão criou,
    // senão sobraria uma tarefa a mais na lista. Só apaga se ela ainda estiver pendente.
    async desfazerConclusao(id: number, agora: string): Promise<void> {
      await banco.withTransactionAsync(async () => {
        await marcar('concluida_em', id, null);
        await banco.runAsync(
          'UPDATE tarefas SET excluida_em = ? WHERE origem_id = ? AND concluida_em IS NULL AND excluida_em IS NULL',
          agora,
          id,
        );
      });
    },
    excluir: (id: number, agora: string) => marcar('excluida_em', id, agora),
    restaurar: (id: number) => marcar('excluida_em', id, null),
  };
}

export type TarefasRepositorio = ReturnType<typeof criarTarefasRepositorio>;
