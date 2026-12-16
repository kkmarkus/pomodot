import { criarBancoDeTeste } from '../bancoDeTeste';
import { migracoes, type Migracao } from '../../../dados/migracoes/lista';
import { migrar } from '../../../dados/migracoes/migrar';

const versao = async (b: ReturnType<typeof criarBancoDeTeste>) =>
  (await b.getFirstAsync<{ user_version: number }>('PRAGMA user_version'))!.user_version;

const nomes = async (b: ReturnType<typeof criarBancoDeTeste>, tipo: string) =>
  (await b.getAllAsync<{ name: string }>(`SELECT name FROM sqlite_master WHERE type = '${tipo}' ORDER BY name`)).map((l) => l.name);

describe('migrar', () => {
  it('cria o esquema do zero', async () => {
    const b = criarBancoDeTeste();
    await migrar(b);
    expect(await versao(b)).toBe(migracoes.length);
    expect(await nomes(b, 'table')).toEqual(['preferencias', 'sessoes', 'tarefas']);
    expect(await nomes(b, 'index')).toEqual(
      expect.arrayContaining(['ux_tarefas_origem', 'ux_sessoes_ativa', 'ix_sessoes_tarefa', 'ix_sessoes_inicio']),
    );
  });

  it('é idempotente', async () => {
    const b = criarBancoDeTeste();
    await migrar(b);
    await b.runAsync("INSERT INTO preferencias VALUES ('a', '1')");
    await migrar(b);
    expect(await b.getAllAsync('SELECT * FROM preferencias')).toHaveLength(1);
  });

  const m1: Migracao = { versao: 1, descricao: 'a', sql: 'CREATE TABLE a (x TEXT);' };
  const m2: Migracao = { versao: 2, descricao: 'b', sql: 'ALTER TABLE a ADD COLUMN y TEXT;' };

  it('atualiza de versão para versão mantendo os dados', async () => {
    const b = criarBancoDeTeste();
    await migrar(b, [m1]);
    await b.runAsync("INSERT INTO a (x) VALUES ('dado')");
    await migrar(b, [m1, m2]);
    expect(await versao(b)).toBe(2);
    expect(await b.getFirstAsync('SELECT x, y FROM a')).toEqual({ x: 'dado', y: null });
  });

  it('a versão 2 preenche a estimativa original só de quem já tinha foco', async () => {
    const b = criarBancoDeTeste();
    await migrar(b, migracoes.slice(0, 1));
    await b.execAsync(`
      INSERT INTO tarefas (id, titulo, estimativa, criada_em) VALUES (1, 'com foco', 3, 'x'), (2, 'sem foco', 2, 'x');
      INSERT INTO sessoes (tarefa_id, fase, estado, inicio, duracao_planejada_seg) VALUES (1, 'foco', 'ativa', 'x', 1500);
    `);
    await migrar(b);
    expect(await b.getAllAsync('SELECT id, estimativa_inicial FROM tarefas ORDER BY id')).toEqual([
      { id: 1, estimativa_inicial: 3 },
      { id: 2, estimativa_inicial: null },
    ]);
  });

  it('migração com erro desfaz tudo e mantém a versão', async () => {
    const b = criarBancoDeTeste();
    await migrar(b, [m1]);
    const ruim: Migracao = { versao: 2, descricao: 'ruim', sql: 'CREATE TABLE b (z TEXT); SELECT * FROM nao_existe;' };
    await expect(migrar(b, [m1, ruim])).rejects.toThrow();
    expect(await versao(b)).toBe(1);
    expect(await nomes(b, 'table')).toEqual(['a']);
  });

  it('recusa banco mais novo que o app', async () => {
    const b = criarBancoDeTeste();
    await migrar(b, [m1, m2]);
    await expect(migrar(b, [m1])).rejects.toThrow(/versão 2/);
  });

  it('recusa lista fora de ordem', async () => {
    await expect(migrar(criarBancoDeTeste(), [m2])).rejects.toThrow(/fora de ordem/);
  });
});
