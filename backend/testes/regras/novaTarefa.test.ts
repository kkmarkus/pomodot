import {
  comPrazo, aplicarMudanca, minutosEstimados, comEstimativa, horaSemDia, linhaSemTitulo, montarRascunho, montarRascunhos, mostrarChips, opcoesDePrazo, paraEdicao,
  mensagemSemTitulo, podeSalvar, rotuloDoSalvar, SEM_ESCOLHAS,
  avisoVisivel,
} from '../../regras/novaTarefa';
import { interpretar } from '../../regras/parser';
import { escreverNoTexto, type Mudanca } from '../../regras/textoDaTarefa';

const AGORA = new Date(2026, 11, 13, 10, 0); // domingo 13/12/2026, 10:00
const HOJE = { ano: 2026, mes: 12, dia: 13 };
const ler = (texto: string) => interpretar(texto, AGORA).tarefas[0];
const montar = (texto: string, estimativa?: number) => montarRascunho(ler(texto), estimativa);

describe('montarRascunho', () => {
  it('usa o que o parser leu, com 1 pomodoro por padrão', () => {
    expect(montar('estudar amanhã 19h')).toEqual({
      titulo: 'estudar', prazoData: '2026-12-14', prazoHora: '19:00', recorrencia: null, estimativa: 1,
    });
  });

  it('a estimativa escolhida vence a do texto e fica entre 0 e 12', () => {
    expect(montar('estudar 2h').estimativa).toBe(4);
    expect(montar('estudar 2h', 0).estimativa).toBe(0);
    expect(montar('estudar 6h30').estimativa).toBe(12);
    expect(montar('estudar', -1).estimativa).toBe(0);
  });

  it('cada linha guarda os próprios pomodoros', () => {
    const lidas = interpretar('estudar\nler 1h\ncorrer', AGORA).tarefas;
    const escolhas = comEstimativa(comEstimativa(SEM_ESCOLHAS, 0, 3), 2, 0);
    expect(montarRascunhos(lidas, escolhas).map((r) => r.estimativa)).toEqual([3, 2, 0]);
  });

  it('não grava repetição sem data', () => {
    const lida = ler('estudar toda terça a partir de 31/04');
    expect(lida).toMatchObject({ prazoData: null, recorrencia: { frequencia: 'semanal', dias: [2] } });
    expect(montarRascunho(lida)).toMatchObject({ prazoData: null, recorrencia: null });
  });

  it('o aviso some depois que a sugestão daquela linha foi usada', () => {
    const lida = ler('pagar 31/04');
    expect(avisoVisivel(lida, SEM_ESCOLHAS)?.codigo).toBe('data_invalida');
    expect(avisoVisivel(lida, { ...SEM_ESCOLHAS, avisosDispensados: [lida.linha] })).toBeUndefined();
  });
});

describe('botão salvar', () => {
  const salvar = (texto: string) => {
    const lidas = interpretar(texto, AGORA).tarefas;
    const rascunhos = montarRascunhos(lidas, SEM_ESCOLHAS);
    return [podeSalvar(rascunhos), rotuloDoSalvar(lidas, rascunhos)];
  };

  it('decide se pode salvar e o texto', () => {
    expect(salvar('')).toEqual([false, 'SALVAR TAREFA']);
    expect(salvar('amanhã')).toEqual([false, 'SALVAR TAREFA']);
    expect(salvar('estudar')).toEqual([true, 'SALVAR TAREFA']);
    expect(salvar('pagar 31/04')).toEqual([true, 'SALVAR SEM PRAZO']);
    expect(salvar('a\nb')).toEqual([true, 'SALVAR 2 TAREFAS']);
    expect(salvar('a\npagar 31/04\nb')).toEqual([true, 'SALVAR 3 TAREFAS · 1 SEM PRAZO']);
    expect(salvar('a\namanhã')).toEqual([false, 'SALVAR 2 TAREFAS']);
  });
});

describe('prazo, repetição e edição', () => {
  const base = { titulo: 'x', prazoData: '2026-12-20', prazoHora: '09:00', recorrencia: { frequencia: 'mensal' as const, diaDoMes: 20 }, estimativa: 2 };

  it('tirar o prazo tira a hora e a repetição', () => {
    expect(comPrazo(base, null)).toMatchObject({ prazoData: null, prazoHora: null, recorrencia: null });
    expect(comPrazo(base, '2026-12-21')).toMatchObject({ prazoData: '2026-12-21', prazoHora: '09:00' });
  });

  it('monta o rascunho de uma tarefa existente', () => {
    expect(paraEdicao({ ...base, id: 1, concluidaEm: null, criadaEm: 'z', excluidaEm: null, origemId: null, estimativaInicial: null })).toEqual(base);
  });

  it('chips de prazo e minutos estimados', () => {
    expect(opcoesDePrazo(HOJE)).toEqual([
      { rotulo: 'HOJE', data: '2026-12-13' },
      { rotulo: 'AMANHÃ', data: '2026-12-14' },
      { rotulo: '+1 SEMANA', data: '2026-12-20' },
    ]);
    expect(minutosEstimados(3)).toBe(75);
  });
});

describe('editar por toque (aplicarMudanca)', () => {
  const quarta = { frequencia: 'semanal' as const, dias: [3] };

  it.each<[string, Mudanca]>([
    ['estudar', { data: '2026-12-20' }],
    ['estudar amanhã 19h', { data: '2026-12-20' }],
    ['estudar amanhã 19h', { data: null }],
    ['estudar', { hora: '19:00' }],
    ['estudar', { hora: '08:00' }],
    ['estudar amanhã 19h', { hora: null }],
    ['estudar 19h', { hora: null }],
    ['estudar amanhã', { hora: '07:30' }],
    ['estudar', { recorrencia: quarta }],
    ['estudar 20/12', { recorrencia: quarta }],
    ['estudar toda terça 19h', { recorrencia: null }],
    ['estudar toda terça', { data: '2026-12-18' }],
  ])('dá o mesmo resultado que escrever no texto: %s %j', (texto, mudanca) => {
    const novo = escreverNoTexto(texto, ler(texto), mudanca, AGORA)!;
    expect(aplicarMudanca(montarRascunho(ler(texto)), mudanca, AGORA)).toEqual(
      montarRascunho(ler(novo)),
    );
  });

  it('numa tarefa atrasada, a repetição nova conta a partir de hoje', () => {
    const atrasada = { titulo: 'x', prazoData: '2026-12-01', prazoHora: null, recorrencia: null, estimativa: 1 };
    expect(aplicarMudanca(atrasada, { recorrencia: quarta }, AGORA).prazoData).toBe('2026-12-16');
  });
});

describe('revisão linha a linha', () => {
  it('oferece os atalhos só sem prazo e sem aviso, e nota a hora sem dia', () => {
    expect([mostrarChips(ler('estudar')), mostrarChips(ler('estudar amanhã')), mostrarChips(ler('pagar 31/04'))]).toEqual([true, false, false]);
    expect([horaSemDia(ler('pagar 31/04 às 15h')), horaSemDia(ler('estudar 19h')), horaSemDia(ler('estudar'))]).toEqual([true, false, false]);
  });

  it('diz qual linha só tem data ou hora', () => {
    const rascunhos = (texto: string) => montarRascunhos(interpretar(texto, AGORA).tarefas, SEM_ESCOLHAS);
    expect(linhaSemTitulo(rascunhos('a\n\namanhã'))).toBe(2);
    expect(linhaSemTitulo(rascunhos('a\nb'))).toBeNull();
  });

  it('explica o SALVAR apagado, com uma linha ou várias', () => {
    const rascunhos = (texto: string) => montarRascunhos(interpretar(texto, AGORA).tarefas, SEM_ESCOLHAS);
    expect(mensagemSemTitulo(rascunhos('amanhã'))).toBe('Só tem data ou hora: escreva o que fazer.');
    expect(mensagemSemTitulo(rascunhos('às 15h'))).toBe('Só tem data ou hora: escreva o que fazer.');
    expect(mensagemSemTitulo(rascunhos('a\n\namanhã'))).toBe('A linha 2 só tem data ou hora: escreva o que fazer nela.');
    expect(mensagemSemTitulo(rascunhos('revisar slides amanhã'))).toBeNull();
    expect(mensagemSemTitulo(rascunhos(''))).toBeNull(); // nada escrito: não há o que explicar
  });
});
