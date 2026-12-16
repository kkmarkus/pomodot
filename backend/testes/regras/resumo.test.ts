import type { Sessao } from '../../dados/sessoesRepositorio';
import { montarResumo, tempoNaTarefa, textoDoQueFalta } from '../../regras/resumo';

const sessao = (extra: Partial<Sessao> = {}): Sessao => ({
  id: 1, tarefaId: 1, fase: 'foco', estado: 'completa', inicio: '2026-12-14T10:00:00.000Z', fim: '2026-12-14T10:25:00.000Z',
  duracaoPlanejadaSeg: 1500, pausadoSeg: 0, pausadoDesde: null, focadoSeg: 1500, ...extra,
});

describe('resumo', () => {
  it('soma todo o tempo focado, mas só conta sessão de 5 min ou mais', () => {
    const daTarefa = [
      sessao(), sessao({ id: 2, estado: 'interrompida', focadoSeg: 120 }), sessao({ id: 3, fase: 'pausa_curta', focadoSeg: 300 }),
    ];
    expect(montarResumo(daTarefa[0], daTarefa, daTarefa)).toEqual({
      completa: true, focadoSeg: 1500, planejadoSeg: 1500, feitas: 1, totalSeg: 1620, pomodorosHoje: 1,
    });
  });

  it('diz o que falta para a estimativa', () => {
    expect([textoDoQueFalta(3, 4), textoDoQueFalta(1, 4), textoDoQueFalta(4, 4), textoDoQueFalta(6, 4)]).toEqual([
      'falta 1', 'faltam 3', 'estimativa atingida', '2 além da estimativa',
    ]);
  });

  it('mostra o tempo em minutos até uma hora', () => {
    expect([tempoNaTarefa(1500), tempoNaTarefa(5400)]).toEqual([{ valor: '25', unidade: 'MIN' }, { valor: '1,5', unidade: 'H' }]);
  });
});
