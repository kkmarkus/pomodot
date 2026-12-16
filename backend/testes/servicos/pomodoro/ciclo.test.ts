import { migrar } from '../../../dados/migracoes/migrar';
import { criarSessoesRepositorio } from '../../../dados/sessoesRepositorio';
import { criarTarefasRepositorio } from '../../../dados/tarefasRepositorio';
import { criarBancoDeTeste } from '../../dados/bancoDeTeste';
import { AJUSTES_PADRAO } from '../../../regras/ajustes';
import { criarCicloPomodoro } from '../../../servicos/pomodoro/ciclo';

const em = (min: number) => new Date(new Date(2026, 11, 14, 10).getTime() + min * 60_000);

async function preparar(pausaAutomatica = false) {
  const banco = criarBancoDeTeste();
  await migrar(banco);
  const tarefa = await criarTarefasRepositorio(banco).criar({ titulo: 'Estudar' }, em(-60).toISOString());
  const repo = criarSessoesRepositorio(banco);
  return { repo, id: tarefa.id, ciclo: criarCicloPomodoro(repo, { ...AJUSTES_PADRAO, pausaAutomatica }) };
}

describe('ciclo do pomodoro', () => {
  it('não inicia um segundo foco por cima do primeiro', async () => {
    const { ciclo, id } = await preparar();
    const primeiro = await ciclo.iniciarFoco(id, em(0));
    expect((await ciclo.iniciarFoco(id, em(1))).id).toBe(primeiro.id);
  });

  it('o toque pausa e retoma, gravando no banco', async () => {
    const { ciclo, repo, id } = await preparar();
    await ciclo.iniciarFoco(id, em(0));
    await ciclo.alternarPausa(em(5));
    expect((await repo.buscarAtiva())?.pausadoDesde).toBe(em(5).toISOString());
    await ciclo.alternarPausa(em(7));
    expect(await repo.buscarAtiva()).toMatchObject({ pausadoDesde: null, pausadoSeg: 120 });
  });

  it('fecha o foco que acabou com o app fechado', async () => {
    const { ciclo, id } = await preparar();
    await ciclo.iniciarFoco(id, em(0));
    const { ativa, fechada } = await ciclo.sincronizar(em(120));
    expect(ativa).toBeNull();
    expect(fechada).toMatchObject({ estado: 'completa', focadoSeg: 1500, fim: em(25).toISOString() });
  });

  it('com pausa automática, a pausa conta a partir do fim do foco', async () => {
    const { ciclo, id } = await preparar(true);
    await ciclo.iniciarFoco(id, em(0));
    expect((await ciclo.sincronizar(em(27))).ativa).toMatchObject({ fase: 'pausa_curta', inicio: em(25).toISOString() });
  });

  it('com pausa automática e muito tempo fora, fecha a pausa e não começa outro foco', async () => {
    const { ciclo, id } = await preparar(true);
    await ciclo.iniciarFoco(id, em(0));
    const { ativa, fechada } = await ciclo.sincronizar(em(120));
    expect(ativa).toBeNull();
    expect(fechada).toMatchObject({ fase: 'pausa_curta', fim: em(30).toISOString() });
  });

  it('a pausa depois do quarto foco é a longa', async () => {
    const { ciclo, id } = await preparar();
    for (let i = 0; i < 4; i++) {
      await ciclo.iniciarFoco(id, em(i * 40));
      await ciclo.sincronizar(em(i * 40 + 25));
    }
    expect((await ciclo.iniciarPausa(id, em(160))).fase).toBe('pausa_longa');
  });

  it('sessões de outro dia, mesmo adiante, não entram no ciclo de hoje', async () => {
    const { ciclo, repo, id } = await preparar();
    const amanha = await repo.iniciar({ tarefaId: id, fase: 'foco', duracaoPlanejadaSeg: 1500 }, em(24 * 60).toISOString());
    await repo.salvar({ ...amanha, estado: 'completa', fim: em(24 * 60 + 25).toISOString(), focadoSeg: 1500 });
    expect(await ciclo.doDia(em(0))).toEqual([]);
  });
});
