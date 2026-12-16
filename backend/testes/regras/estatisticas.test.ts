import { migrar } from '../../dados/migracoes/migrar';
import { criarSessoesRepositorio, type FaseSessao } from '../../dados/sessoesRepositorio';
import { criarTarefasRepositorio } from '../../dados/tarefasRepositorio';
import { criarBancoDeTeste } from '../dados/bancoDeTeste';
import { hojeDe, type Data } from '../../utils/datas';
import { limitesDoPeriodo, montarEstatisticas, textoDaComparacao, type Periodo } from '../../regras/estatisticas';
import { semanaDeFoco } from '../../regras/inicio';

const AGORA = new Date(2026, 11, 16, 12); // quarta-feira
const em = (mes: number, dia: number, hora = 9) => new Date(2026, mes - 1, dia, hora).toISOString();

async function preparar() {
  const banco = criarBancoDeTeste();
  await migrar(banco);
  const tarefas = criarTarefasRepositorio(banco);
  const repo = criarSessoesRepositorio(banco);
  const nova = async (titulo: string, estimativa = 1) => (await tarefas.criar({ titulo, estimativa }, em(1, 1))).id;
  const foco = async (tarefaId: number, mes: number, dia: number, minutos: number, fase: FaseSessao = 'foco') => {
    const s = await repo.iniciar({ tarefaId, fase, duracaoPlanejadaSeg: 1500 }, em(mes, dia));
    await repo.salvar({ ...s, estado: minutos >= 20 ? 'completa' : 'interrompida', fim: em(mes, dia, 10), focadoSeg: minutos * 60 });
    return s.id;
  };
  const numeros = async (periodo: Periodo) =>
    montarEstatisticas(periodo, await tarefas.listarTodas(), await repo.listarEntre('0', '9999'), 4, AGORA);
  return { banco, tarefas, repo, nova, foco, numeros };
}

it('a semana vai de domingo a sábado e o anterior para no mesmo dia e hora', () => {
  const curto = (d: Data) => `${d.dia}/${d.mes}`;
  const l = limitesDoPeriodo('semana', AGORA);
  expect([curto(l.inicio), curto(l.fim), curto(l.inicioAnterior)]).toEqual(['13/12', '20/12', '6/12']);
  expect(l.corteAnterior).toEqual(new Date(2026, 11, 9, 12));
  const m = limitesDoPeriodo('mes', new Date(2026, 2, 31, 8));
  expect([curto(m.inicio), curto(m.fim), curto(m.inicioAnterior)]).toEqual(['1/3', '1/4', '1/2']);
  expect(m.corteAnterior).toEqual(new Date(2026, 2, 1)); // fevereiro não tem dia 31
  expect(limitesDoPeriodo('mes', AGORA).corteAnterior).toEqual(new Date(2026, 10, 16, 12));
});

it('diz por extenso se foi a mais ou a menos que no período anterior', () => {
  expect(textoDaComparacao('semana', 3.4 * 3600)).toMatchObject({ etiqueta: '3,4H A MAIS', mais: true, resto: 'QUE NA SEMANA PASSADA' });
  expect(textoDaComparacao('mes', -1800)).toMatchObject({ etiqueta: '0,5H A MENOS', mais: false, resto: 'QUE NO MÊS PASSADO' });
  expect(textoDaComparacao('mes', 200)).toMatchObject({ etiqueta: null, resto: 'IGUAL AO MÊS PASSADO' });
});

it('soma foco, pomodoros e comparação por período, sem pausas nem descartadas', async () => {
  const { nova, foco, repo, numeros } = await preparar();
  const a = await nova('Estudar');
  await foco(a, 12, 7, 25); // semana anterior, dentro do mesmo ponto
  await foco(a, 12, 11, 25); // semana anterior, depois de quarta
  await foco(a, 12, 13, 25);
  await foco(a, 12, 16, 10); // interrompida: conta tempo, não pomodoro
  await foco(a, 12, 16, 5, 'pausa_curta');
  await repo.descartar(await foco(a, 12, 16, 25));
  await foco(a, 11, 3, 50); // mês anterior
  const tarde = await repo.iniciar({ tarefaId: a, fase: 'foco', duracaoPlanejadaSeg: 1500 }, em(12, 9, 15));
  await repo.salvar({ ...tarde, estado: 'completa', fim: em(12, 9, 16), focadoSeg: 40 * 60 }); // quarta passada, depois das 12h

  const semana = await numeros('semana');
  expect([semana.focoSeg / 60, semana.diferencaSeg / 60, semana.pomodoros, semana.metaSeg / 3600]).toEqual([35, 10, 1, 20]);
  const sessoes = await repo.listarEntre('0', '9999');
  expect(semanaDeFoco(sessoes, hojeDe(AGORA)).reduce((t, d) => t + d.segundos, 0)).toBe(semana.focoSeg);

  const mes = await numeros('mes');
  expect([mes.focoSeg / 60, mes.diferencaSeg / 60, mes.pomodoros, mes.metaSeg / 3600]).toEqual([125, 75, 4, 88]); // a sessão de quarta passada conta no mês
});

it('junta ocorrências pelo nome, mantém excluídas e agrupa o que passa de cinco em "outras"', async () => {
  const { nova, foco, tarefas, numeros } = await preparar();
  const violao1 = await nova('Aula de violão');
  const violao2 = await nova('Aula de Violão');
  await foco(violao1, 12, 13, 60);
  await foco(violao2, 12, 14, 60);
  const ids: number[] = [];
  for (let i = 1; i <= 5; i++) ids.push(await nova(`Tarefa ${i}`));
  for (let i = 0; i < 5; i++) await foco(ids[i], 12, 15, 50 - i * 5);
  await tarefas.excluir(ids[0], em(12, 15));

  const e = await numeros('semana');
  expect(e.principais.map((a) => [a.titulo, a.segundos / 60, a.cor])).toEqual([
    ['Aula de violão', 120, 0], ['Tarefa 1', 50, 1], ['Tarefa 2', 45, 2], ['Tarefa 3', 40, 3], ['Tarefa 4', 35, 4],
  ]);
  expect(e.outrasSeg / 60).toBe(30);
});

it('estimativas usam a inicial, entram concluídas antigas e saem lembretes e tarefas sem tempo', async () => {
  const { nova, foco, tarefas, numeros } = await preparar();
  expect((await numeros('semana')).estimativas).toBeNull();

  const mudada = await nova('Estimativa mudada', 4);
  await foco(mudada, 11, 2, 25); // grava a inicial = 4
  await tarefas.atualizar(mudada, { titulo: 'Estimativa mudada', estimativa: 1 });
  await tarefas.concluir(mudada, em(11, 2)); // concluída há bem mais de 72h: 1 de 4, errou
  const certa = await nova('Certa', 2);
  await foco(certa, 12, 14, 25);
  await tarefas.concluir(certa, em(12, 14));
  await tarefas.concluir(await nova('Lembrete', 0), em(12, 14));
  await tarefas.concluir(await nova('Sem tempo', 1), em(12, 14));
  await foco(await nova('Pendente', 1), 12, 14, 25);

  expect((await numeros('semana')).estimativas).toEqual({ certas: 1, total: 2, porcento: 50 });
});

it('o mapa tem 26 semanas, para em hoje e usa a cor da atividade principal do dia', async () => {
  const { nova, foco, numeros } = await preparar();
  const a = await nova('Muito');
  const b = await nova('Pouco');
  await foco(a, 12, 1, 300);
  await foco(a, 12, 16, 10);
  await foco(b, 12, 16, 25);
  const { mapa, sequencia, temFoco } = await numeros('semana');
  expect([mapa.length, mapa[25].length, temFoco, sequencia]).toEqual([26, 7, true, 1]);
  expect(mapa[25].map((d) => d && d.iso.slice(8))).toEqual(['13', '14', '15', '16', null, null, null]);
  expect(mapa[25][3]).toEqual({ iso: '2026-12-16', segundos: 35 * 60, cor: 1 });
});
