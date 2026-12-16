import {
  agruparTarefas, contagemDeHoje, contarSessoesPorTarefa, desdeConcluidas, descricaoDoPrazo, ehLembrete,
  mensagemVazia, modeloDePontos, proximaAoConcluir, secoesDoFiltro, sessaoContaNaTarefa, tarefasParaFoco, tempoDesde,
  type TarefaDaLista,
} from '../../regras/tarefas';

// Terça-feira, 11/08/2026, 10:30
const AGORA = new Date(2026, 7, 11, 10, 30);
const HOJE = { ano: 2026, mes: 8, dia: 11 };

const t = (id: number, extra: Partial<TarefaDaLista> = {}): TarefaDaLista => ({
  id, titulo: `t${id}`, prazoData: null, prazoHora: null, recorrencia: null, estimativa: 1, concluidaEm: null, ...extra,
});
const ids = (lista: TarefaDaLista[]) => lista.map((x) => x.id);
const local = (a: number, m: number, d: number, h = 12) => new Date(a, m - 1, d, h).toISOString();

describe('tarefasParaFoco', () => {
  it('deixa de fora lembretes e concluídas', () => {
    const lista = [t(1), t(2, { estimativa: 0 }), t(3, { concluidaEm: local(2026, 8, 11) }), t(4, { prazoData: '2026-08-09' })];
    expect(ids(tarefasParaFoco(lista, AGORA))).toEqual([4, 1]);
    expect(tarefasParaFoco([t(2, { estimativa: 0 })], AGORA)).toEqual([]);
  });
});

describe('agruparTarefas', () => {
  const tarefas = [
    t(1, { prazoData: '2026-08-09' }), // atrasada
    t(2, { prazoData: '2026-08-11', prazoHora: '14:00' }),
    t(3, { prazoData: '2026-08-11' }),
    t(4, { prazoData: '2026-08-11', prazoHora: '09:00' }),
    t(5, { prazoData: '2026-08-12' }),
    t(6, { prazoData: '2026-08-20', prazoHora: '08:00' }),
    t(7, { prazoData: '2026-08-20' }),
    t(8),
    t(9, { prazoData: '2026-08-09', concluidaEm: local(2026, 8, 10) }),
    t(10, { prazoData: '2026-08-10', prazoHora: '08:00' }), // atrasada com hora
    t(11, { prazoData: '2026-08-12', concluidaEm: local(2026, 8, 11, 9) }), // concluída mais recente
  ];
  const g = agruparTarefas(tarefas, AGORA);

  it('HOJE reúne hoje e atrasadas: com hora primeiro (na ordem do dia), depois as sem hora', () => {
    expect(ids(g.hoje)).toEqual([10, 4, 2, 1, 3]);
  });

  it('PRÓXIMOS DIAS por data e hora; SEM PRAZO na ordem de criação', () => {
    expect(ids(g.proximos)).toEqual([5, 6, 7]);
    expect(ids(g.semPrazo)).toEqual([8]);
  });

  it('atrasada é por dia: hoje às 8h ainda não é atrasada, ontem é', () => {
    expect(ids(g.atrasadas)).toEqual([1, 10]);
    expect(g.atrasadas.some((x) => x.id === 4)).toBe(false);
  });

  it('concluídas à parte, da mais recente para a mais antiga, e fora dos outros grupos', () => {
    expect(ids(g.concluidas)).toEqual([11, 9]);
    expect([...g.hoje, ...g.proximos, ...g.semPrazo, ...g.atrasadas].some((x) => x.concluidaEm)).toBe(false);
  });

  it('desdeConcluidas recua exatamente 72 horas', () => {
    expect(desdeConcluidas(AGORA)).toBe(new Date(AGORA.getTime() - 72 * 3600 * 1000).toISOString());
  });
});

describe('secoesDoFiltro', () => {
  const g = agruparTarefas([t(1, { prazoData: '2026-08-09' }), t(2), t(3, { prazoData: '2026-08-20' })], AGORA);

  it.each([
    ['todas', ['hoje', 'proximos', 'semPrazo']],
    ['hoje', ['hoje']],
    ['proximas', ['proximos']],
    ['semPrazo', ['semPrazo']],
    ['atrasadas', ['atrasadas']],
    ['concluidas', ['concluidas']],
  ] as const)('filtro %s', (filtro, esperado) => {
    expect(secoesDoFiltro(g, filtro).map((s) => s.chave)).toEqual(esperado);
  });

  it('cada filtro tem sua frase para lista vazia', () => {
    expect(mensagemVazia('hoje')).toBe('Nada para hoje.');
    expect(mensagemVazia('atrasadas')).toBe('Nada atrasado. Bom sinal.');
    expect(mensagemVazia('concluidas')).toBe('Nenhuma tarefa concluída nas últimas 72h.');
  });
});

describe('contagemDeHoje: prazo hoje + atrasadas + concluídas hoje', () => {
  it('conta o que é do dia e quantas já foram feitas', () => {
    const lista = [
      t(1, { prazoData: '2026-08-10' }), // atrasada: entra
      t(2, { prazoData: '2026-08-11' }), // hoje: entra
      t(3, { concluidaEm: local(2026, 8, 11, 8) }), // sem prazo, mas concluída hoje: entra, feita
      t(4, { prazoData: '2026-08-10', concluidaEm: local(2026, 8, 10) }), // concluída ontem: fora
      t(5, { prazoData: '2026-08-12' }), // amanhã: fora
      t(6), // sem prazo e pendente: fora
    ];
    expect(contagemDeHoje(lista, AGORA)).toEqual({ feitas: 1, total: 3 });
  });

  it('sem nada no dia, 0 de 0', () => {
    expect(contagemDeHoje([], AGORA)).toEqual({ feitas: 0, total: 0 });
  });
});

describe('modeloDePontos', () => {
  it.each([
    [3, 0, ['vazio', 'vazio', 'vazio'], 0],
    [3, 2, ['feito', 'feito', 'vazio'], 0],
    [3, 3, ['feito', 'feito', 'feito'], 0],
    [3, 5, ['feito', 'feito', 'feito', 'extra', 'extra'], 0], // fez além do estimado
    [8, 8, Array(8).fill('feito'), 0], // 8 cabem
    [9, 0, Array(7).fill('vazio'), 2], // 9 não cabem: 7 pontos e "+2"
    [5, 12, ['feito', 'feito', 'feito', 'feito', 'feito', 'extra', 'extra'], 5],
  ])('estimativa %i, %i feitas', (estimativa, feitas, pontos, excedente) => {
    expect(modeloDePontos(estimativa, feitas)).toEqual({ pontos, excedente });
  });
});

describe('sessões que contam na tarefa', () => {
  const s = (extra = {}) => ({ tarefaId: 1, fase: 'foco' as const, estado: 'completa' as const, focadoSeg: 1500, ...extra });

  it('foco com pelo menos 5 minutos focados, mesmo interrompido', () => {
    expect(sessaoContaNaTarefa(s())).toBe(true);
    expect(sessaoContaNaTarefa(s({ estado: 'interrompida', focadoSeg: 300 }))).toBe(true);
  });

  it.each([
    ['menos de 5 min', { focadoSeg: 299 }],
    ['descartada', { estado: 'descartada' }],
    ['ainda ativa (sem tempo gravado)', { estado: 'ativa', focadoSeg: null }],
    ['pausa', { fase: 'pausa_curta' }],
  ])('não conta: %s', (_nome, extra) => expect(sessaoContaNaTarefa(s(extra))).toBe(false));

  it('contarSessoesPorTarefa agrupa só as que contam', () => {
    const mapa = contarSessoesPorTarefa([s(), s(), s({ tarefaId: 2 }), s({ focadoSeg: 10 }), s({ tarefaId: 2, estado: 'descartada' })]);
    expect(mapa.get(1)).toBe(2);
    expect(mapa.get(2)).toBe(1);
    expect(mapa.get(3)).toBeUndefined();
  });
});

describe('ehLembrete', () => {
  it('estimativa 0 é lembrete', () => {
    expect(ehLembrete(t(1, { estimativa: 0 }))).toBe(true);
    expect(ehLembrete(t(1))).toBe(false);
  });
});

describe('descricaoDoPrazo', () => {
  const d = (extra: Partial<TarefaDaLista>) => descricaoDoPrazo(t(1, extra), HOJE);

  it.each([
    [{}, '—'],
    [{ prazoData: '2026-08-11' }, 'HOJE'],
    [{ prazoData: '2026-08-17' }, 'SEG 17 AGO'],
    [{ prazoData: '2026-12-01' }, 'TER 1 DEZ'],
    [{ recorrencia: { frequencia: 'semanal', dias: [5] } }, 'TODA SEXTA'],
    [{ recorrencia: { frequencia: 'semanal', dias: [6] } }, 'TODO SÁBADO'],
    [{ recorrencia: { frequencia: 'semanal', dias: [0] } }, 'TODO DOMINGO'],
    [{ recorrencia: { frequencia: 'semanal', dias: [0, 1, 2, 3, 4, 5, 6] } }, 'TODO DIA'],
    [{ recorrencia: { frequencia: 'semanal', dias: [2, 4] } }, 'TODA SEMANA: TER E QUI'],
    [{ recorrencia: { frequencia: 'semanal', dias: [2, 4, 5] } }, 'TODA SEMANA: TER, QUI E SEX'],
    [{ recorrencia: { frequencia: 'mensal', diaDoMes: 15 } }, 'TODO DIA 15'],
    [{ recorrencia: { frequencia: 'nesimo', n: -1, dia: 5 } }, 'ÚLTIMA SEXTA DO MÊS'],
    [{ recorrencia: { frequencia: 'nesimo', n: 1, dia: 1 } }, 'PRIMEIRA SEGUNDA DO MÊS'],
    [{ recorrencia: { frequencia: 'nesimo', n: 4, dia: 4 } }, 'QUARTA QUINTA DO MÊS'],
  ] as [Partial<TarefaDaLista>, string][])('%j -> %s', (extra, texto) => expect(d(extra).texto).toBe(texto));

  it('a recorrência vale mais que a data do prazo; a hora vai separada (para o sininho)', () => {
    expect(d({ prazoData: '2026-08-17', prazoHora: '09:00', recorrencia: { frequencia: 'mensal', diaDoMes: 5 } })).toEqual({ texto: 'TODO DIA 5', hora: '09:00' });
    expect(d({ prazoData: '2026-08-11', prazoHora: '14:30' })).toEqual({ texto: 'HOJE', hora: '14:30' });
  });
});

describe('proximaAoConcluir', () => {
  const rec = (extra: Partial<TarefaDaLista>) => t(1, { titulo: 'Aula', estimativa: 2, prazoHora: '19:00', ...extra });

  it('sem recorrência não há próxima', () => {
    expect(proximaAoConcluir(t(1, { prazoData: '2026-08-11' }), HOJE)).toBeNull();
  });

  it('semanal terça e quinta, concluída no dia: a próxima é a quinta', () => {
    const r = proximaAoConcluir(rec({ prazoData: '2026-08-11', recorrencia: { frequencia: 'semanal', dias: [2, 4] } }), HOJE);
    expect(r).toEqual({ titulo: 'Aula', prazoData: '2026-08-13', prazoHora: '19:00', estimativa: 2, recorrencia: { frequencia: 'semanal', dias: [2, 4] } });
  });

  it('concluída atrasada: conta a partir de hoje, não de uma data que já passou', () => {
    const r = proximaAoConcluir(rec({ prazoData: '2026-08-04', recorrencia: { frequencia: 'semanal', dias: [2, 4] } }), HOJE);
    expect(r?.prazoData).toBe('2026-08-13');
  });

  it('concluída adiantada: conta a partir do prazo, para não duplicar a ocorrência', () => {
    const r = proximaAoConcluir(rec({ prazoData: '2026-08-13', recorrencia: { frequencia: 'semanal', dias: [2, 4] } }), HOJE);
    expect(r?.prazoData).toBe('2026-08-18');
  });

  it('mensal e enésimo dia da semana do mês', () => {
    const mensal = proximaAoConcluir(rec({ prazoData: '2026-08-15', recorrencia: { frequencia: 'mensal', diaDoMes: 15 } }), { ano: 2026, mes: 8, dia: 15 });
    expect(mensal?.prazoData).toBe('2026-09-15');
    const ultima = proximaAoConcluir(rec({ prazoData: '2026-08-28', recorrencia: { frequencia: 'nesimo', n: -1, dia: 5 } }), { ano: 2026, mes: 8, dia: 28 });
    expect(ultima?.prazoData).toBe('2026-09-25');
  });
});

describe('tempoDesde (rótulo das concluídas)', () => {
  const h = (horas: number) => new Date(AGORA.getTime() - horas * 3600 * 1000).toISOString();

  it.each([
    [0.5, 'AGORA HÁ POUCO'],
    [1, 'HÁ 1H'],
    [5, 'HÁ 5H'],
    [23.9, 'HÁ 23H'],
    [25, 'HÁ 1D'],
    [71, 'HÁ 2D'],
  ])('%f h atrás -> %s', (horas, texto) => expect(tempoDesde(h(horas), AGORA)).toBe(texto));
});
