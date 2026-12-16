import type { Sessao } from '../../dados/sessoesRepositorio';
import { sessoesDoHistorico, textoDaSessao } from '../../regras/historico';

const sessao = (id: number, mais: Partial<Sessao> = {}): Sessao => ({
  id, tarefaId: 1, fase: 'foco', estado: 'completa', inicio: new Date(2026, 11, 13, 9, 5).toISOString(), fim: null,
  duracaoPlanejadaSeg: 1500, pausadoSeg: 0, pausadoDesde: null, focadoSeg: 1500, ...mais,
});

describe('histórico de sessões', () => {
  it('mostra só foco fechado, da mais nova para a mais antiga', () => {
    const todas = [sessao(1), sessao(2, { fase: 'pausa_curta' }), sessao(3), sessao(4, { estado: 'ativa' })];
    expect(sessoesDoHistorico(todas).map((s) => s.id)).toEqual([3, 1]);
  });

  it('descreve quando foi e quanto durou, no horário do aparelho', () => {
    const hoje = { ano: 2026, mes: 12, dia: 13 };
    expect(textoDaSessao(sessao(1), hoje)).toEqual({ quando: 'HOJE · 09:05', detalhe: '25 MIN · COMPLETA' });
    expect(textoDaSessao(sessao(1, { estado: 'interrompida', focadoSeg: 600 }), { ...hoje, dia: 14 })).toEqual({
      quando: 'DOM 13 DEZ · 09:05', detalhe: '10 MIN · INTERROMPIDA',
    });
  });
});
