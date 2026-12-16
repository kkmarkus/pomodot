import { migrar } from '../../dados/migracoes/migrar';
import { criarSessoesRepositorio, type FaseSessao } from '../../dados/sessoesRepositorio';
import { criarTarefasRepositorio } from '../../dados/tarefasRepositorio';
import { criarBancoDeTeste } from '../dados/bancoDeTeste';
import { hojeDe } from '../../utils/datas';
import {
  avisoDeAtrasadas, avisoFoiDispensado, cabecalho, emHoras, segundosFocados, semanaDeFoco, sequenciaDeDias,
} from '../../regras/inicio';

const AGORA = new Date(2026, 11, 16, 10); // quarta-feira
const em = (dia: number, hora = 9) => new Date(2026, 11, dia, hora).toISOString();

async function preparar() {
  const banco = criarBancoDeTeste();
  await migrar(banco);
  const tarefas = criarTarefasRepositorio(banco);
  const repo = criarSessoesRepositorio(banco);
  const { id } = await tarefas.criar({ titulo: 'Estudar' }, em(1));
  const sessao = async (dia: number, minutos: number, fase: FaseSessao = 'foco') => {
    const s = await repo.iniciar({ tarefaId: id, fase, duracaoPlanejadaSeg: 1500 }, em(dia));
    await repo.salvar({ ...s, estado: 'completa', fim: em(dia, 10), focadoSeg: minutos * 60 });
    return s.id;
  };
  return { tarefas, repo, sessao, todas: () => repo.listarEntre('0', '9999') };
}

describe('números do Início, lidos do banco', () => {
  it('soma só o foco, por dia, de domingo a sábado', async () => {
    const { sessao, todas } = await preparar();
    await sessao(12, 25); // sábado anterior: fora da semana
    await sessao(13, 10); // domingo: abre a semana
    await sessao(14, 25);
    await sessao(16, 50);
    await sessao(16, 5, 'pausa_curta');
    const semana = semanaDeFoco(await todas(), hojeDe(AGORA));
    expect(semana.map((d) => d.segundos / 60)).toEqual([10, 25, 0, 50, 0, 0, 0]);
    expect(semana.map((d) => d.letra).join('')).toBe('DSTQQSS');
    expect(semana.findIndex((d) => d.ehHoje)).toBe(3);
    expect(segundosFocados(await todas())).toBe(110 * 60);
  });

  it('sessão descartada não conta', async () => {
    const { repo, sessao, todas } = await preparar();
    await repo.descartar(await sessao(16, 25));
    expect(sequenciaDeDias(await todas(), hojeDe(AGORA))).toBe(0);
  });

  it('a sequência vale até ontem enquanto hoje não tem foco', async () => {
    const { sessao, todas } = await preparar();
    await sessao(12, 25);
    await sessao(14, 25);
    await sessao(15, 25);
    expect(sequenciaDeDias(await todas(), hojeDe(AGORA))).toBe(2);
    await sessao(16, 1);
    expect(sequenciaDeDias(await todas(), hojeDe(AGORA))).toBe(3);
  });

  it('avisa a atrasada mais antiga e conta as demais', async () => {
    const { tarefas } = await preparar();
    await tarefas.criar({ titulo: 'Ontem', prazoData: '2026-12-15' }, em(1));
    await tarefas.criar({ titulo: 'Semana passada', prazoData: '2026-12-08' }, em(1));
    await tarefas.criar({ titulo: 'Hoje', prazoData: '2026-12-16' }, em(1));
    const aviso = avisoDeAtrasadas(await tarefas.listar(), AGORA)!;
    expect([aviso.quantidade, aviso.maisUrgente.titulo]).toEqual([2, 'Semana passada']);
  });
});

it('o aviso dispensado só volta antes de reabrir o app se outra tarefa atrasar', () => {
  expect([avisoFoiDispensado([1, 2], [1, 2]), avisoFoiDispensado([1, 2], [2])]).toEqual([true, true]);
  expect([avisoFoiDispensado([1, 2], [1, 2, 3]), avisoFoiDispensado([], [1])]).toEqual([false, false]);
});

it('monta o cabeçalho e formata horas', () => {
  expect(cabecalho(AGORA)).toEqual({ data: 'QUA · 16 DEZ', saudacao: 'BOM DIA' });
  expect(cabecalho(new Date(2026, 11, 16, 19)).saudacao).toBe('BOA NOITE');
  expect([emHoras(0), emHoras(5400)]).toEqual(['0,0', '1,5']);
});
