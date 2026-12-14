import type { Banco } from './banco';

export type FaseSessao = 'foco' | 'pausa_curta' | 'pausa_longa';
export type EstadoSessao = 'ativa' | 'completa' | 'interrompida' | 'descartada';

export interface Sessao {
  id: number;
  tarefaId: number;
  fase: FaseSessao;
  estado: EstadoSessao;
  inicio: string; // ISO 8601 UTC
  fim: string | null;
  duracaoPlanejadaSeg: number;
  pausadoSeg: number;
  pausadoDesde: string | null;
  focadoSeg: number | null; // gravado ao fechar; null enquanto aberta
}

export interface NovaSessao {
  tarefaId: number;
  fase: FaseSessao;
  duracaoPlanejadaSeg: number;
}

export class ErroSessaoAtiva extends Error {
  constructor() {
    super('Já existe uma sessão ativa');
    this.name = 'ErroSessaoAtiva';
  }
}

interface Linha {
  id: number; tarefa_id: number; fase: FaseSessao; estado: EstadoSessao; inicio: string;
  fim: string | null; duracao_planejada_seg: number; pausado_seg: number;
  pausado_desde: string | null; focado_seg: number | null;
}

const paraSessao = (l: Linha): Sessao => ({
  id: l.id,
  tarefaId: l.tarefa_id,
  fase: l.fase,
  estado: l.estado,
  inicio: l.inicio,
  fim: l.fim,
  duracaoPlanejadaSeg: l.duracao_planejada_seg,
  pausadoSeg: l.pausado_seg,
  pausadoDesde: l.pausado_desde,
  focadoSeg: l.focado_seg,
});

export function criarSessoesRepositorio(banco: Banco) {
  // Descartada fica registrada, mas "sai de todas as contas": nenhuma listagem a devolve.
  const listar = async (filtro: string, ...p: (string | number)[]) =>
    (await banco.getAllAsync<Linha>(
      `SELECT * FROM sessoes WHERE estado <> 'descartada' AND ${filtro} ORDER BY inicio, id`,
      ...p,
    )).map(paraSessao);

  return {
    async iniciar(nova: NovaSessao, agora: string): Promise<Sessao> {
      try {
        const r = await banco.runAsync(
          `INSERT INTO sessoes (tarefa_id, fase, estado, inicio, duracao_planejada_seg)
           VALUES (?, ?, 'ativa', ?, ?)`,
          nova.tarefaId, nova.fase, agora, nova.duracaoPlanejadaSeg,
        );
        const l = await banco.getFirstAsync<Linha>('SELECT * FROM sessoes WHERE id = ?', r.lastInsertRowId);
        return paraSessao(l!);
      } catch (erro) {
        // O índice parcial é quem garante a regra, mesmo com duas chamadas simultâneas.
        // Só a mensagem: instanceof falha com erros vindos de outro contexto (Jest, módulo nativo).
        if (/UNIQUE constraint failed: sessoes\.estado/.test(String((erro as { message?: unknown })?.message))) {
          throw new ErroSessaoAtiva();
        }
        throw erro;
      }
    },

    async buscarAtiva(): Promise<Sessao | null> {
      const l = await banco.getFirstAsync<Linha>("SELECT * FROM sessoes WHERE estado = 'ativa'");
      return l ? paraSessao(l) : null;
    },

    async buscar(id: number): Promise<Sessao | null> {
      const l = await banco.getFirstAsync<Linha>('SELECT * FROM sessoes WHERE id = ?', id);
      return l ? paraSessao(l) : null;
    },

    // As transições (pausar, retomar, encerrar, descartar) são regras puras que
    // devolvem a sessão nova; aqui só gravamos o resultado.
    async salvar(s: Sessao): Promise<void> {
      const r = await banco.runAsync(
        `UPDATE sessoes SET tarefa_id = ?, fase = ?, estado = ?, inicio = ?, fim = ?,
           duracao_planejada_seg = ?, pausado_seg = ?, pausado_desde = ?, focado_seg = ?
         WHERE id = ?`,
        s.tarefaId, s.fase, s.estado, s.inicio, s.fim, s.duracaoPlanejadaSeg,
        s.pausadoSeg, s.pausadoDesde, s.focadoSeg, s.id,
      );
      if (r.changes === 0) throw new Error(`Sessão ${s.id} não encontrada`);
    },

    // "Descartar" do histórico: fica registrada, mas sai de todas as contas. A ativa não entra.
    async descartar(id: number): Promise<void> {
      const r = await banco.runAsync("UPDATE sessoes SET estado = 'descartada' WHERE id = ? AND estado <> 'ativa'", id);
      if (r.changes === 0) throw new Error(`Sessão ${id} não pode ser descartada`);
    },

    listarPorTarefa: (tarefaId: number) => listar('tarefa_id = ?', tarefaId),
    // Uma consulta para a lista inteira (a tela conta os pontos de cada tarefa).
    listarPorTarefas: (tarefaIds: number[]) =>
      tarefaIds.length === 0 ? Promise.resolve([]) : listar(`tarefa_id IN (${tarefaIds.map(() => '?').join(', ')})`, ...tarefaIds),
    // Intervalo semiaberto [de, ate) sobre o início da sessão.
    listarEntre: (de: string, ate: string) => listar('inicio >= ? AND inicio < ?', de, ate),
  };
}

export type SessoesRepositorio = ReturnType<typeof criarSessoesRepositorio>;
