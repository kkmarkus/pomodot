import { lerBackup, montarBackup, VERSAO_DO_BACKUP } from '../../regras/backup';
import { criarBackupRepositorio } from '../../dados/backupRepositorio';
import type { Banco } from '../../dados/banco';
import { migracoes } from '../../dados/migracoes/lista';
import { migrar } from '../../dados/migracoes/migrar';
import { criarPreferenciasRepositorio } from '../../dados/preferenciasRepositorio';
import { criarSessoesRepositorio } from '../../dados/sessoesRepositorio';
import { criarTarefasRepositorio } from '../../dados/tarefasRepositorio';
import { criarBancoDeTeste } from './bancoDeTeste';

const AGORA = new Date(2026, 11, 15, 10);
const em = (dia: number) => new Date(2026, 11, dia, 9).toISOString();

async function preparar() {
  const banco = criarBancoDeTeste();
  await migrar(banco);
  const tarefas = criarTarefasRepositorio(banco);
  const sessoes = criarSessoesRepositorio(banco);
  const { id } = await tarefas.criar({ titulo: 'Aula', estimativa: 3, prazoData: '2026-12-10', recorrencia: { frequencia: 'semanal', dias: [2] } }, em(1));
  const s = await sessoes.iniciar({ tarefaId: id, fase: 'foco', duracaoPlanejadaSeg: 1500 }, em(2));
  await sessoes.salvar({ ...s, estado: 'completa', fim: em(2), focadoSeg: 1500 });
  await tarefas.atualizar(id, { titulo: 'Aula', estimativa: 1, prazoData: '2026-12-10', recorrencia: { frequencia: 'semanal', dias: [2] } });
  await tarefas.concluir(id, em(10), { titulo: 'Aula', estimativa: 1, prazoData: '2026-12-17' });
  await criarPreferenciasRepositorio(banco).definir('foco_min', '50');
  return { banco, tarefas, sessoes };
}

const exportar = async (banco: Banco) => montarBackup(await criarBackupRepositorio(banco).ler(), AGORA);
const restaurar = async (banco: Banco, conteudo: string) => {
  const lido = lerBackup(conteudo);
  if (!lido.ok) throw new Error(lido.motivo);
  await criarBackupRepositorio(banco).substituirTudo(lido.dados);
};

it('a versão do backup acompanha as migrações', () => {
  expect(VERSAO_DO_BACKUP).toBe(migracoes.length);
});

it('exportar e restaurar em outro banco devolve os mesmos dados', async () => {
  const origem = await preparar();
  const arquivo = await exportar(origem.banco);
  const destino = await preparar(); // já tem dados, que devem sumir
  await destino.tarefas.criar({ titulo: 'Sobrando' }, em(3));

  await restaurar(destino.banco, arquivo);

  expect(await exportar(destino.banco)).toBe(arquivo);
  const [primeira, segunda] = await destino.tarefas.listarTodas();
  expect([primeira.estimativa, primeira.estimativaInicial, segunda.origemId]).toEqual([1, 3, primeira.id]);
});

it('o pomodoro em andamento não entra no backup e impede restaurar', async () => {
  const { banco, sessoes } = await preparar();
  const arquivo = await exportar(banco);
  await sessoes.iniciar({ tarefaId: 1, fase: 'foco', duracaoPlanejadaSeg: 1500 }, em(11)); // a tarefa 1 já tem a estimativa inicial
  expect(await exportar(banco)).toBe(arquivo);
  await expect(restaurar(banco, arquivo)).rejects.toThrow('andamento');
});

it('arquivo estranho, de outra versão ou corrompido é recusado sem tocar no banco', async () => {
  const { banco } = await preparar();
  const antes = await exportar(banco);
  const alterado = (mudar: (a: any) => void) => {
    const a = JSON.parse(antes);
    mudar(a);
    return JSON.stringify(a);
  };
  const ruins = [
    'não é json',
    '{"app":"outro"}',
    alterado((a) => (a.versaoDoEsquema = 9)),
    alterado((a) => (a.sessoes[0].tarefa_id = 99)),
    alterado((a) => (a.tarefas[0].titulo = '')),
    alterado((a) => (a.tarefas[1].id = a.tarefas[0].id)),
    alterado((a) => (a.preferencias.foco_min = 50)),
    // O prazo e a estimativa precisam ser coisas que o app sabe mostrar.
    alterado((a) => (a.tarefas[0].prazo_data = 'amanhã')),
    alterado((a) => (a.tarefas[0].prazo_data = '2026-02-31')),
    alterado((a) => Object.assign(a.tarefas[0], { prazo_data: '2026-12-20', prazo_hora: '25:00' })),
    alterado((a) => Object.assign(a.tarefas[0], { prazo_data: '2026-12-20', prazo_hora: '9:00' })),
    alterado((a) => Object.assign(a.tarefas[0], { prazo_data: null, prazo_hora: '10:00' })),
    alterado((a) => (a.tarefas[0].estimativa = 99)),
    alterado((a) => (a.tarefas[0].estimativa = 2.5)),
    alterado((a) => (a.tarefas[0].estimativa_inicial = 99)),
  ];
  for (const ruim of ruins) await expect(restaurar(banco, ruim)).rejects.toThrow();
  expect(await exportar(banco)).toBe(antes);
});

it('se uma linha falhar no banco, nada é apagado', async () => {
  const { banco } = await preparar();
  const antes = await exportar(banco);
  // A validação já recusa hora sem data; para provar a segunda barreira, a linha vai direto ao repositório.
  const { dados } = lerBackup(antes) as Extract<ReturnType<typeof lerBackup>, { ok: true }>;
  dados.tarefas[1] = { ...dados.tarefas[1], prazo_data: null, prazo_hora: '10:00' };
  await expect(criarBackupRepositorio(banco).substituirTudo(dados)).rejects.toThrow();
  expect(await exportar(banco)).toBe(antes);
});
