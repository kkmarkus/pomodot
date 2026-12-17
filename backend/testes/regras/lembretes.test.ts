import type { Tarefa } from '../../dados/tarefasRepositorio';
import { AJUSTES_PADRAO } from '../../regras/ajustes';
import { instanteDoPrazo, lembretesDeTarefas, MAXIMO_DE_LEMBRETES, MAXIMO_DE_LINHAS_DO_GRUPO } from '../../regras/lembretes';

const AGORA = new Date(2026, 11, 16, 10, 0).getTime();
const tarefa = (id: number, extra: Partial<Tarefa> = {}): Tarefa => ({
  id, titulo: `Tarefa ${id}`, prazoData: '2026-12-16', prazoHora: '15:30', recorrencia: null, estimativa: 2,
  estimativaInicial: null, concluidaEm: null, criadaEm: '2026-12-01T00:00:00.000Z', excluidaEm: null, origemId: null, ...extra,
});

describe('lembretes na hora da tarefa', () => {
  it('é a hora de parede da tarefa, no fuso do aparelho', () => {
    expect(instanteDoPrazo('2026-12-16', '15:30')).toBe(new Date(2026, 11, 16, 15, 30).getTime());
  });

  it('um lembrete por tarefa aberta com data e hora no futuro', () => {
    expect(lembretesDeTarefas([tarefa(1)], AJUSTES_PADRAO, AGORA)).toEqual([
      { id: 'tarefa1', tarefaId: 1, quandoMs: new Date(2026, 11, 16, 15, 30).getTime(), titulo: 'Tarefa 1', corpo: 'Hora de começar · 2 pomodoros', categoria: 'lembreteFoco', tarefaIds: [1] },
    ]);
  });

  it('tarefa de 0 pomodoros é lembrete, com outro texto e outro botão', () => {
    const l = lembretesDeTarefas([tarefa(1, { estimativa: 0 })], AJUSTES_PADRAO, AGORA)[0];
    expect(l.corpo).toBe('Lembrete de hoje');
    expect(l.categoria).toBe('lembreteSimples');
  });

  it('um pomodoro só, no singular', () => {
    expect(lembretesDeTarefas([tarefa(1, { estimativa: 1 })], AJUSTES_PADRAO, AGORA)[0].corpo).toBe('Hora de começar · 1 pomodoro');
  });

  it('ignora o que não tem hora, já passou, foi concluído ou excluído', () => {
    const lista = [
      tarefa(1, { prazoHora: null }),
      tarefa(2, { prazoData: null, prazoHora: null }),
      tarefa(3, { prazoHora: '09:00' }),
      tarefa(4, { concluidaEm: '2026-12-16T09:00:00.000Z' }),
      tarefa(5, { excluidaEm: '2026-12-16T09:00:00.000Z' }),
    ];
    expect(lembretesDeTarefas(lista, AJUSTES_PADRAO, AGORA)).toEqual([]);
  });

  it('uma data malformada não derruba os lembretes das outras tarefas', () => {
    const lista = [tarefa(1, { prazoData: 'ontem' }), tarefa(2)];
    expect(lembretesDeTarefas(lista, AJUSTES_PADRAO, AGORA).map((l) => l.id)).toEqual(['tarefa2']);
  });

  it('nenhum com as notificações desligadas', () => {
    expect(lembretesDeTarefas([tarefa(1)], { ...AJUSTES_PADRAO, notificacoes: false }, AGORA)).toEqual([]);
  });

  it('fica com os mais próximos, em ordem', () => {
    const muitas = Array.from({ length: MAXIMO_DE_LEMBRETES + 5 }, (_, i) => tarefa(i + 1, { prazoData: '2027-01-10', prazoHora: `${String(Math.floor(i / 60)).padStart(2, '0')}:${String(i % 60).padStart(2, '0')}` }));
    const r = lembretesDeTarefas(muitas, AJUSTES_PADRAO, AGORA);
    expect(r).toHaveLength(MAXIMO_DE_LEMBRETES);
    expect(r.map((l) => l.quandoMs)).toEqual([...r.map((l) => l.quandoMs)].sort((a, b) => a - b));
  });

  it('a próxima ocorrência de uma recorrente entra como tarefa própria', () => {
    const proxima = tarefa(2, { origemId: 1, prazoData: '2026-12-23' });
    expect(lembretesDeTarefas([tarefa(1, { concluidaEm: '2026-12-16T09:00:00.000Z' }), proxima], AJUSTES_PADRAO, AGORA).map((l) => l.id)).toEqual(['tarefa2']);
  });

  it('tarefas na mesma hora viram uma notificação só, com uma linha por tarefa', () => {
    const r = lembretesDeTarefas([tarefa(2, { titulo: 'Pagar a luz', estimativa: 0 }), tarefa(1, { titulo: 'Estudar' }), tarefa(3, { prazoHora: '16:00' })], AJUSTES_PADRAO, AGORA);
    expect(r).toHaveLength(2);
    expect(r[0]).toMatchObject({ id: 'tarefa1-2', tarefaId: 1, tarefaIds: [1, 2], titulo: '2 tarefas às 15:30', corpo: '• Estudar\n• Pagar a luz', categoria: 'lembreteGrupo' });
    expect(r[1].id).toBe('tarefa3');
  });

  it('o grupo mostra poucas linhas e conta o resto', () => {
    const muitas = Array.from({ length: 8 }, (_, i) => tarefa(i + 1));
    const [g] = lembretesDeTarefas(muitas, AJUSTES_PADRAO, AGORA);
    expect(g.corpo.split('\n')).toHaveLength(MAXIMO_DE_LINHAS_DO_GRUPO + 1);
    expect(g.corpo.endsWith('e mais 3')).toBe(true);
    expect(g.tarefaIds).toHaveLength(8);
  });
});
