import type { Sessao } from '../../dados/sessoesRepositorio';
import { AJUSTES_PADRAO, type Ajustes } from '../../regras/ajustes';
import { acompanhamentoDoFoco, avisosDeFim } from '../../regras/avisos';

const INICIO = '2026-12-14T10:00:00.000Z';
const ms = (min: number, seg = 0) => Date.parse(INICIO) + (min * 60 + seg) * 1000;
const sessao = (extra: Partial<Sessao> = {}): Sessao => ({
  id: 1, tarefaId: 1, fase: 'foco', estado: 'ativa', inicio: INICIO, fim: null,
  duracaoPlanejadaSeg: 1500, pausadoSeg: 0, pausadoDesde: null, focadoSeg: null, ...extra,
});
const ajustes = (extra: Partial<Ajustes> = {}): Ajustes => ({ ...AJUSTES_PADRAO, ...extra });

describe('avisos de fim de fase', () => {
  it('é um aviso no fim previsto do foco', () => {
    expect(avisosDeFim(sessao(), [], ajustes(), ms(10))).toEqual([
      { id: 'fimDeFase1', quandoMs: ms(25), titulo: 'Foco terminou', corpo: 'Hora de uma pausa.' },
    ]);
  });

  it('o fim da pausa avisa para voltar ao foco', () => {
    const pausa = sessao({ fase: 'pausa_curta', duracaoPlanejadaSeg: 300 });
    expect(avisosDeFim(pausa, [], ajustes(), ms(1))).toEqual([
      { id: 'fimDeFase1', quandoMs: ms(5), titulo: 'Pausa terminou', corpo: 'Hora de voltar ao foco.' },
    ]);
  });

  it('o horário desconta o tempo parado', () => {
    expect(avisosDeFim(sessao({ pausadoSeg: 120 }), [], ajustes(), ms(10))[0].quandoMs).toBe(ms(27));
  });

  it('nenhum aviso: desligado, sem sessão, pausada ou encerrada', () => {
    expect(avisosDeFim(sessao(), [], ajustes({ notificacoes: false }), ms(10))).toEqual([]);
    expect(avisosDeFim(null, [], ajustes(), ms(10))).toEqual([]);
    expect(avisosDeFim(sessao({ pausadoDesde: new Date(ms(5)).toISOString() }), [], ajustes(), ms(10))).toEqual([]);
    expect(avisosDeFim(sessao({ estado: 'completa' }), [], ajustes(), ms(10))).toEqual([]);
  });

  it('não agenda o que está a menos de um segundo ou já passou (o app aberto toca o som)', () => {
    expect(avisosDeFim(sessao(), [], ajustes(), ms(25) - 500)).toEqual([]);
    expect(avisosDeFim(sessao(), [], ajustes(), ms(26))).toEqual([]);
  });

  it('com pausa automática, avisa o fim do foco e o da pausa que vem depois', () => {
    const avisos = avisosDeFim(sessao(), [], ajustes({ pausaAutomatica: true }), ms(10));
    expect(avisos.map((a) => [a.id, a.quandoMs, a.titulo])).toEqual([
      ['fimDeFase1', ms(25), 'Foco terminou'],
      ['fimDeFase2', ms(30), 'Pausa terminou'],
    ]);
  });

  it('com pausa automática, se o fim do foco já passou, só resta o aviso da pausa', () => {
    const avisos = avisosDeFim(sessao(), [], ajustes({ pausaAutomatica: true }), ms(26));
    expect(avisos.map((a) => [a.id, a.titulo])).toEqual([['fimDeFase1', 'Pausa terminou']]);
  });
});

describe('acompanhamento do foco fora da tela', () => {
  const hhmm = (ms: number) => `${String(new Date(ms).getHours()).padStart(2, '0')}:${String(new Date(ms).getMinutes()).padStart(2, '0')}`;

  it('leva o fim previsto para a contagem regressiva e a hora do fim no texto', () => {
    expect(acompanhamentoDoFoco(sessao(), ajustes(), true)).toEqual({
      titulo: 'Foco em andamento',
      corpo: `Termina às ${hhmm(ms(25))}. Toque para voltar.`,
      fimMs: ms(25),
    });
    const pausa = acompanhamentoDoFoco(sessao({ fase: 'pausa_longa', duracaoPlanejadaSeg: 900 }), ajustes(), true);
    expect(pausa?.titulo).toBe('Pausa longa em andamento');
    expect(pausa?.fimMs).toBe(ms(15));
  });

  it('o fim desconta o tempo parado', () => {
    const a = acompanhamentoDoFoco(sessao({ pausadoSeg: 120 }), ajustes(), true);
    expect(a?.fimMs).toBe(ms(27));
    expect(a?.corpo).toContain(hhmm(ms(27)));
  });

  it('pausada diz que está pausada, sem contagem', () => {
    const pausada = sessao({ pausadoDesde: new Date(ms(5)).toISOString() });
    expect(acompanhamentoDoFoco(pausada, ajustes(), true)).toEqual({ titulo: 'Foco pausado', corpo: 'Toque para voltar ao Foco.', fimMs: null });
  });

  it('nada: na tela do Foco, desligado, sem sessão ou encerrada', () => {
    expect(acompanhamentoDoFoco(sessao(), ajustes(), false)).toBeNull();
    expect(acompanhamentoDoFoco(sessao(), ajustes({ acompanhamento: false }), true)).toBeNull();
    expect(acompanhamentoDoFoco(sessao(), ajustes({ notificacoes: false }), true)).toBeNull();
    expect(acompanhamentoDoFoco(null, ajustes(), true)).toBeNull();
    expect(acompanhamentoDoFoco(sessao({ estado: 'completa' }), ajustes(), true)).toBeNull();
  });
});
