import { migrar } from '../../dados/migracoes/migrar';
import { criarSessoesRepositorio, ErroSessaoAtiva, type Sessao } from '../../dados/sessoesRepositorio';
import { criarTarefasRepositorio } from '../../dados/tarefasRepositorio';
import { criarBancoDeTeste } from './bancoDeTeste';

async function preparar() {
  const banco = criarBancoDeTeste();
  await migrar(banco);
  const tarefas = criarTarefasRepositorio(banco);
  const tarefa = await tarefas.criar({ titulo: 'Estudar' }, '2026-12-13T09:00:00.000Z');
  return { banco, tarefas, tarefa, repo: criarSessoesRepositorio(banco) };
}

const T0 = '2026-12-13T10:00:00.000Z';
const fechar = (s: Sessao, extra: Partial<Sessao> = {}): Sessao => ({
  ...s, estado: 'completa', fim: '2026-12-13T10:25:00.000Z', focadoSeg: 1500, ...extra,
});

describe('sessoesRepositorio', () => {
  it('inicia uma sessão ativa e a encontra', async () => {
    const { repo, tarefa } = await preparar();
    const s = await repo.iniciar({ tarefaId: tarefa.id, fase: 'foco', duracaoPlanejadaSeg: 1500 }, T0);
    expect(s).toMatchObject({ estado: 'ativa', fim: null, pausadoSeg: 0, pausadoDesde: null, focadoSeg: null, inicio: T0 });
    expect(await repo.buscarAtiva()).toEqual(s);
  });

  it('fixa a estimativa original no primeiro foco, mesmo que a tarefa mude depois', async () => {
    const { repo, tarefas, tarefa } = await preparar();
    const nova = { tarefaId: tarefa.id, fase: 'foco' as const, duracaoPlanejadaSeg: 1500 };
    const inicial = async () => (await tarefas.buscarPorId(tarefa.id))!.estimativaInicial;

    await tarefas.atualizar(tarefa.id, { titulo: 'Estudar', estimativa: 2 }); // antes de começar, vale
    expect(await inicial()).toBeNull();
    await repo.salvar(fechar(await repo.iniciar(nova, T0)));
    await tarefas.atualizar(tarefa.id, { titulo: 'Estudar', estimativa: 5 });
    await repo.iniciar(nova, T0);

    expect(await inicial()).toBe(2);
    expect((await tarefas.buscarPorId(tarefa.id))!.estimativa).toBe(5);
  });

  it('pausa e lembrete não fixam estimativa original', async () => {
    const { repo, tarefas, tarefa } = await preparar();
    await repo.salvar(fechar(await repo.iniciar({ tarefaId: tarefa.id, fase: 'pausa_curta', duracaoPlanejadaSeg: 300 }, T0)));
    const lembrete = await tarefas.criar({ titulo: 'Pagar luz', estimativa: 0 }, T0);
    await repo.iniciar({ tarefaId: lembrete.id, fase: 'foco', duracaoPlanejadaSeg: 1500 }, T0);

    expect((await tarefas.buscarPorId(tarefa.id))!.estimativaInicial).toBeNull();
    expect((await tarefas.buscarPorId(lembrete.id))!.estimativaInicial).toBeNull();
  });

  it('recusa a segunda sessão ativa', async () => {
    const { repo, tarefa } = await preparar();
    const nova = { tarefaId: tarefa.id, fase: 'foco' as const, duracaoPlanejadaSeg: 1500 };
    await repo.iniciar(nova, T0);
    await expect(repo.iniciar(nova, T0)).rejects.toBeInstanceOf(ErroSessaoAtiva);
  });

  it('fechar a sessão libera a próxima e permite várias fechadas', async () => {
    const { repo, tarefa } = await preparar();
    const nova = { tarefaId: tarefa.id, fase: 'foco' as const, duracaoPlanejadaSeg: 1500 };
    for (let i = 0; i < 3; i++) {
      const s = await repo.iniciar(nova, T0);
      await repo.salvar(fechar(s));
    }
    expect(await repo.buscarAtiva()).toBeNull();
    await repo.iniciar(nova, T0);
    expect(await repo.buscarAtiva()).not.toBeNull();
  });

  it('salva pausa em andamento', async () => {
    const { repo, tarefa } = await preparar();
    const s = await repo.iniciar({ tarefaId: tarefa.id, fase: 'foco', duracaoPlanejadaSeg: 1500 }, T0);
    await repo.salvar({ ...s, pausadoDesde: '2026-12-13T10:05:00.000Z', pausadoSeg: 30 });
    expect(await repo.buscarAtiva()).toMatchObject({ pausadoDesde: '2026-12-13T10:05:00.000Z', pausadoSeg: 30 });
  });

  it('o banco recusa estados incoerentes', async () => {
    const { repo, tarefa } = await preparar();
    const s = await repo.iniciar({ tarefaId: tarefa.id, fase: 'foco', duracaoPlanejadaSeg: 1500 }, T0);
    await expect(repo.salvar({ ...s, estado: 'completa' })).rejects.toThrow(); // fechada sem fim
    await expect(repo.salvar(fechar(s, { estado: 'ativa' }))).rejects.toThrow(); // ativa com fim
    await expect(repo.salvar(fechar(s, { focadoSeg: null }))).rejects.toThrow(); // fim sem focado
    await expect(repo.salvar(fechar(s, { pausadoDesde: T0 }))).rejects.toThrow(); // fechada e pausada
    await expect(repo.iniciar({ tarefaId: tarefa.id, fase: 'foco', duracaoPlanejadaSeg: 0 }, T0)).rejects.toThrow();
  });

  it('recusa tarefa inexistente (chave estrangeira)', async () => {
    const { repo } = await preparar();
    await expect(repo.iniciar({ tarefaId: 999, fase: 'foco', duracaoPlanejadaSeg: 1500 }, T0)).rejects.toThrow();
  });

  it('lista por tarefa e por período, sem as descartadas', async () => {
    const { repo, tarefa, tarefas } = await preparar();
    const outra = await tarefas.criar({ titulo: 'Outra' }, T0);
    const nova = (tarefaId: number) => ({ tarefaId, fase: 'foco' as const, duracaoPlanejadaSeg: 1500 });
    const a = await repo.iniciar(nova(tarefa.id), '2026-12-12T10:00:00.000Z');
    await repo.salvar(fechar(a, { fim: '2026-12-12T10:25:00.000Z' }));
    const b = await repo.iniciar(nova(tarefa.id), '2026-12-13T10:00:00.000Z');
    await repo.salvar(fechar(b, { estado: 'descartada' }));
    const c = await repo.iniciar(nova(outra.id), '2026-12-13T12:00:00.000Z');
    await repo.salvar(fechar(c));

    expect((await repo.listarPorTarefa(tarefa.id)).map((s) => s.id)).toEqual([a.id]);
    expect((await repo.listarEntre('2026-12-13T00:00:00.000Z', '2026-12-14T00:00:00.000Z')).map((s) => s.id)).toEqual([c.id]);
  });

  it('sessões de tarefa excluída continuam listadas', async () => {
    const { repo, tarefa, tarefas } = await preparar();
    const s = await repo.iniciar({ tarefaId: tarefa.id, fase: 'foco', duracaoPlanejadaSeg: 1500 }, T0);
    await repo.salvar(fechar(s));
    await tarefas.excluir(tarefa.id, T0);
    expect(await repo.listarPorTarefa(tarefa.id)).toHaveLength(1);
  });

  it('salvar sessão inexistente falha', async () => {
    const { repo, tarefa } = await preparar();
    const s = await repo.iniciar({ tarefaId: tarefa.id, fase: 'foco', duracaoPlanejadaSeg: 1500 }, T0);
    await expect(repo.salvar({ ...s, id: 999 })).rejects.toThrow(/não encontrada/);
  });

  it('listarPorTarefas busca várias tarefas de uma vez, sem as descartadas', async () => {
    const { repo, tarefa, tarefas } = await preparar();
    const b = await tarefas.criar({ titulo: 'B' }, T0);
    const c = await tarefas.criar({ titulo: 'C' }, T0);
    const nova = (tarefaId: number) => ({ tarefaId, fase: 'foco' as const, duracaoPlanejadaSeg: 1500 });
    const s1 = await repo.iniciar(nova(tarefa.id), '2026-12-12T10:00:00.000Z');
    await repo.salvar(fechar(s1));
    const s2 = await repo.iniciar(nova(b.id), '2026-12-12T11:00:00.000Z');
    await repo.salvar(fechar(s2, { estado: 'descartada' }));
    const s3 = await repo.iniciar(nova(b.id), '2026-12-12T12:00:00.000Z');
    await repo.salvar(fechar(s3));
    const s4 = await repo.iniciar(nova(c.id), '2026-12-12T13:00:00.000Z');
    await repo.salvar(fechar(s4));

    const lista = await repo.listarPorTarefas([tarefa.id, b.id]);
    expect(lista.map((s) => s.id)).toEqual([s1.id, s3.id]);
    expect(await repo.listarPorTarefas([])).toEqual([]);
  });

  it('descarta uma sessão fechada, que sai das listas; a ativa não pode ser descartada', async () => {
    const { repo, tarefa } = await preparar();
    const nova = { tarefaId: tarefa.id, fase: 'foco' as const, duracaoPlanejadaSeg: 1500 };
    const primeira = await repo.iniciar(nova, T0);
    await repo.salvar(fechar(primeira));
    const ativa = await repo.iniciar(nova, T0);

    await repo.descartar(primeira.id);
    expect((await repo.listarPorTarefa(tarefa.id)).map((s) => s.id)).toEqual([ativa.id]);
    await expect(repo.descartar(ativa.id)).rejects.toThrow();
  });
});
