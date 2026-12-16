import { lerBackup, montarBackup, type DadosDoBackup, type LinhaDeTarefa } from '../../regras/backup';

const tarefa = (extra: Partial<LinhaDeTarefa> = {}): LinhaDeTarefa => ({
  id: 1, titulo: 'Aula', prazo_data: '2026-12-20', prazo_hora: '09:30', recorrencia: null, estimativa: 3,
  estimativa_inicial: null, concluida_em: null, criada_em: '2026-12-01T09:00:00.000Z', excluida_em: null, origem_id: null, ...extra,
});
const dados = (t: LinhaDeTarefa): DadosDoBackup => ({ tarefas: [t], sessoes: [], preferencias: {} });
const ler = (extra: Partial<LinhaDeTarefa>) => lerBackup(montarBackup(dados(tarefa(extra)), new Date(2026, 11, 15)));

describe('prazo e estimativa do backup', () => {
  it.each([
    ['sem prazo', { prazo_data: null, prazo_hora: null }],
    ['só o dia', { prazo_hora: null }],
    ['dia e hora', { prazo_data: '2026-02-28', prazo_hora: '00:00' }],
    ['fim do dia', { prazo_hora: '23:59' }],
    ['lembrete (estimativa 0)', { estimativa: 0 }],
    ['estimativa no teto', { estimativa: 12, estimativa_inicial: 12 }],
  ])('aceita %s', (_nome, extra) => {
    expect(ler(extra).ok).toBe(true);
  });

  it.each([
    ['dia em texto livre', { prazo_data: 'amanhã' }],
    ['dia que não existe', { prazo_data: '2026-02-31' }],
    ['mês 13', { prazo_data: '2026-13-01' }],
    ['dia sem zero à esquerda', { prazo_data: '2026-2-3' }],
    ['hora 25', { prazo_hora: '25:00' }],
    ['minuto 60', { prazo_hora: '09:60' }],
    ['hora sem zero à esquerda', { prazo_hora: '9:00' }],
    ['hora com segundos', { prazo_hora: '09:00:00' }],
    ['hora sem dia', { prazo_data: null, prazo_hora: '10:00' }],
    ['estimativa acima do teto', { estimativa: 13 }],
    ['estimativa fracionada', { estimativa: 2.5 }],
    ['estimativa negativa', { estimativa: -1 }],
    ['estimativa em texto', { estimativa: '3' as unknown as number }],
    ['estimativa inicial acima do teto', { estimativa_inicial: 99 }],
  ])('recusa %s', (_nome, extra) => {
    expect(ler(extra)).toEqual({ ok: false, motivo: 'O backup está incompleto ou corrompido.' });
  });
});
