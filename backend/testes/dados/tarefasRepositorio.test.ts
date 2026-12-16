import { criarTarefasRepositorio } from '../../dados/tarefasRepositorio';
import { migrar } from '../../dados/migracoes/migrar';
import { criarBancoDeTeste } from './bancoDeTeste';

async function preparar() {
  const banco = criarBancoDeTeste();
  await migrar(banco);
  return { banco, repo: criarTarefasRepositorio(banco) };
}

const T0 = '2026-12-13T10:00:00.000Z';

describe('tarefasRepositorio', () => {
  it('cria e lê com os valores padrão', async () => {
    const { repo } = await preparar();
    const t = await repo.criar({ titulo: 'Estudar' }, T0);
    expect(t).toMatchObject({ titulo: 'Estudar', estimativa: 1, prazoData: null, recorrencia: null, concluidaEm: null, criadaEm: T0 });
    expect(await repo.buscarPorId(t.id)).toEqual(t);
    expect(await repo.buscarPorId(999)).toBeNull();
  });

  it('cria várias de uma vez, ou nenhuma', async () => {
    const { repo } = await preparar();
    await expect(repo.criarVarias([{ titulo: 'a' }, { titulo: 'b', prazoHora: '19:00' }], T0)).rejects.toThrow();
    expect(await repo.listar()).toEqual([]);
    await repo.criarVarias([{ titulo: 'a' }, { titulo: 'b' }], T0);
    expect((await repo.listar()).map((t) => t.titulo)).toEqual(['a', 'b']);
  });

  it('aceita lembrete (estimativa 0) e recusa estimativa negativa', async () => {
    const { repo } = await preparar();
    expect((await repo.criar({ titulo: 'Pagar luz', estimativa: 0 }, T0)).estimativa).toBe(0);
    await expect(repo.criar({ titulo: 'x', estimativa: -1 }, T0)).rejects.toThrow();
  });

  it('recusa hora sem data', async () => {
    const { repo } = await preparar();
    await expect(repo.criar({ titulo: 'x', prazoHora: '19:00' }, T0)).rejects.toThrow();
    const t = await repo.criar({ titulo: 'x', prazoData: '2026-12-20', prazoHora: '19:00' }, T0);
    expect(t).toMatchObject({ prazoData: '2026-12-20', prazoHora: '19:00' });
  });

  it('guarda e devolve a recorrência', async () => {
    const { repo } = await preparar();
    const t = await repo.criar({ titulo: 'x', recorrencia: { frequencia: 'semanal', dias: [2, 4] } }, T0);
    expect(t.recorrencia).toEqual({ frequencia: 'semanal', dias: [2, 4] });
  });

  it('recorrência com JSON inválido no banco vira null sem derrubar a tarefa', async () => {
    const { banco, repo } = await preparar();
    const t = await repo.criar({ titulo: 'x' }, T0);
    await banco.runAsync("UPDATE tarefas SET recorrencia = '{quebrado' WHERE id = ?", t.id);
    expect((await repo.buscarPorId(t.id))!.recorrencia).toBeNull();
  });

  it('atualiza os campos editáveis', async () => {
    const { repo } = await preparar();
    const t = await repo.criar({ titulo: 'a' }, T0);
    await repo.atualizar(t.id, { titulo: 'b', prazoData: '2026-12-25', estimativa: 3 });
    expect(await repo.buscarPorId(t.id)).toMatchObject({ titulo: 'b', prazoData: '2026-12-25', estimativa: 3 });
    await expect(repo.atualizar(999, { titulo: 'x' })).rejects.toThrow(/não encontrada/);
  });

  it('conclui e reabre', async () => {
    const { repo } = await preparar();
    const t = await repo.criar({ titulo: 'a' }, T0);
    await repo.concluir(t.id, '2026-12-13T11:00:00.000Z');
    expect((await repo.buscarPorId(t.id))!.concluidaEm).toBe('2026-12-13T11:00:00.000Z');
    await repo.reabrir(t.id);
    expect((await repo.buscarPorId(t.id))!.concluidaEm).toBeNull();
  });

  it('exclui e restaura (DESFAZER); excluída some da lista', async () => {
    const { repo } = await preparar();
    const t = await repo.criar({ titulo: 'a' }, T0);
    await repo.excluir(t.id, T0);
    expect(await repo.listar()).toEqual([]);
    expect((await repo.buscarPorId(t.id))!.excluidaEm).toBe(T0);
    await repo.restaurar(t.id);
    expect(await repo.listar()).toHaveLength(1);
  });

  it('lista concluídas só dentro da janela pedida', async () => {
    const { repo } = await preparar();
    const antiga = await repo.criar({ titulo: 'antiga' }, T0);
    const recente = await repo.criar({ titulo: 'recente' }, T0);
    await repo.criar({ titulo: 'pendente' }, T0);
    await repo.concluir(antiga.id, '2026-12-01T00:00:00.000Z');
    await repo.concluir(recente.id, '2026-12-12T00:00:00.000Z');

    expect((await repo.listar()).map((t) => t.titulo)).toEqual(['pendente']);
    const comJanela = await repo.listar({ incluirConcluidasDesde: '2026-12-10T00:00:00.000Z' });
    expect(comJanela.map((t) => t.titulo)).toEqual(['recente', 'pendente']);
  });

  it('concluir recorrente cria a próxima, ligada à origem', async () => {
    const { repo } = await preparar();
    const t = await repo.criar({ titulo: 'Aula', prazoData: '2026-12-15' }, T0);
    await repo.concluir(t.id, T0, { titulo: 'Aula', prazoData: '2026-12-22' });
    const todas = await repo.listar({ incluirConcluidasDesde: '0' });
    expect(todas).toHaveLength(2);
    expect(todas[1]).toMatchObject({ prazoData: '2026-12-22', origemId: t.id, concluidaEm: null });
  });

  it('reabrir e concluir de novo não duplica a próxima ocorrência', async () => {
    const { repo } = await preparar();
    const t = await repo.criar({ titulo: 'Aula' }, T0);
    const proxima = { titulo: 'Aula', prazoData: '2026-12-22' };
    await repo.concluir(t.id, T0, proxima);
    await repo.reabrir(t.id);
    await repo.concluir(t.id, T0, proxima);
    expect(await repo.listar({ incluirConcluidasDesde: '0' })).toHaveLength(2);
  });

  it('próxima excluída não bloqueia gerar outra', async () => {
    const { repo } = await preparar();
    const t = await repo.criar({ titulo: 'Aula' }, T0);
    await repo.concluir(t.id, T0, { titulo: 'Aula' });
    const filha = (await repo.listar({ incluirConcluidasDesde: '0' }))[1];
    await repo.excluir(filha.id, T0);
    await repo.reabrir(t.id);
    await repo.concluir(t.id, T0, { titulo: 'Aula' });
    expect(await repo.listar({ incluirConcluidasDesde: '0' })).toHaveLength(2);
  });

  it('concluir tarefa inexistente falha e desfaz a próxima ocorrência', async () => {
    const { repo } = await preparar();
    await expect(repo.concluir(999, T0, { titulo: 'x' })).rejects.toThrow(/não encontrada/);
    expect(await repo.listar({ incluirConcluidasDesde: '0' })).toEqual([]);
  });

  describe('desfazerConclusao (DESFAZER do aviso de concluída)', () => {
    it('reabre a tarefa e apaga a próxima ocorrência que a conclusão tinha criado', async () => {
      const { repo } = await preparar();
      const t = await repo.criar({ titulo: 'Aula', prazoData: '2026-08-11' }, T0);
      await repo.concluir(t.id, T0, { titulo: 'Aula', prazoData: '2026-08-18' });
      await repo.desfazerConclusao(t.id, T0);
      const lista = await repo.listar({ incluirConcluidasDesde: '0' });
      expect(lista.map((x) => [x.id, x.concluidaEm])).toEqual([[t.id, null]]);
    });

    it('depois de desfazer, concluir de novo gera a próxima de novo (sem duplicar)', async () => {
      const { repo } = await preparar();
      const t = await repo.criar({ titulo: 'Aula' }, T0);
      await repo.concluir(t.id, T0, { titulo: 'Aula' });
      await repo.desfazerConclusao(t.id, T0);
      await repo.concluir(t.id, T0, { titulo: 'Aula' });
      expect(await repo.listar({ incluirConcluidasDesde: '0' })).toHaveLength(2);
    });

    it('não mexe na próxima ocorrência que já foi concluída', async () => {
      const { repo } = await preparar();
      const t = await repo.criar({ titulo: 'Aula' }, T0);
      await repo.concluir(t.id, T0, { titulo: 'Aula' });
      const filha = (await repo.listar({ incluirConcluidasDesde: '0' }))[1];
      await repo.concluir(filha.id, T0);
      await repo.desfazerConclusao(t.id, T0);
      expect((await repo.buscarPorId(filha.id))!.excluidaEm).toBeNull();
    });

    it('tarefa sem recorrência: só reabre', async () => {
      const { repo } = await preparar();
      const t = await repo.criar({ titulo: 'a' }, T0);
      await repo.concluir(t.id, T0);
      await repo.desfazerConclusao(t.id, T0);
      expect((await repo.buscarPorId(t.id))!.concluidaEm).toBeNull();
    });

    it('tarefa inexistente falha', async () => {
      const { repo } = await preparar();
      await expect(repo.desfazerConclusao(999, T0)).rejects.toThrow(/não encontrada/);
    });
  });
});
