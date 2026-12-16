import type { DadosDoBackup, LinhaDeSessao, LinhaDeTarefa } from '../regras/backup';
import type { Banco } from './banco';
import { criarPreferenciasRepositorio } from './preferenciasRepositorio';

const TAREFA = ['id', 'titulo', 'prazo_data', 'prazo_hora', 'recorrencia', 'estimativa', 'estimativa_inicial', 'concluida_em', 'criada_em', 'excluida_em', 'origem_id'] as const;
const SESSAO = ['id', 'tarefa_id', 'fase', 'estado', 'inicio', 'fim', 'duracao_planejada_seg', 'pausado_seg', 'focado_seg'] as const;

export function criarBackupRepositorio(banco: Banco) {
  const inserir = (tabela: string, colunas: readonly string[], valores: (string | number | null)[]) =>
    banco.runAsync(`INSERT INTO ${tabela} (${colunas.join(', ')}) VALUES (${colunas.map(() => '?').join(', ')})`, ...valores);

  return {
    // O pomodoro em andamento fica de fora: restaurado dias depois, contaria como foco feito.
    async ler(): Promise<DadosDoBackup> {
      return {
        tarefas: await banco.getAllAsync<LinhaDeTarefa>(`SELECT ${TAREFA.join(', ')} FROM tarefas ORDER BY id`),
        sessoes: await banco.getAllAsync<LinhaDeSessao>(`SELECT ${SESSAO.join(', ')} FROM sessoes WHERE estado <> 'ativa' ORDER BY id`),
        preferencias: await criarPreferenciasRepositorio(banco).listar(),
      };
    },

    // Tudo ou nada: se qualquer linha falhar, o banco fica como estava.
    async substituirTudo({ tarefas, sessoes, preferencias }: DadosDoBackup): Promise<void> {
      await banco.withTransactionAsync(async () => {
        const ativa = await banco.getFirstAsync("SELECT 1 AS tem FROM sessoes WHERE estado = 'ativa'");
        if (ativa) throw new Error('Há um pomodoro em andamento');
        // origem_id aponta para a própria tabela: solta antes de apagar e liga depois de inserir.
        await banco.execAsync('DELETE FROM sessoes; DELETE FROM preferencias; UPDATE tarefas SET origem_id = NULL; DELETE FROM tarefas;');
        for (const t of tarefas) await inserir('tarefas', TAREFA, TAREFA.map((c) => (c === 'origem_id' ? null : t[c])));
        for (const t of tarefas) if (t.origem_id !== null) await banco.runAsync('UPDATE tarefas SET origem_id = ? WHERE id = ?', t.origem_id, t.id);
        for (const s of sessoes) await inserir('sessoes', SESSAO, SESSAO.map((c) => s[c]));
        // O gatilho do primeiro foco mexe neste campo ao inserir as sessões: volta ao que era.
        for (const t of tarefas) await banco.runAsync('UPDATE tarefas SET estimativa_inicial = ? WHERE id = ?', t.estimativa_inicial, t.id);
        const repo = criarPreferenciasRepositorio(banco);
        for (const [chave, valor] of Object.entries(preferencias)) await repo.definir(chave, valor);
      });
    },
  };
}
