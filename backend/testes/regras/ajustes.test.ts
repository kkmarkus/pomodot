import { AJUSTES_PADRAO, CHAVES, lerAjustes, LIMITES, minutosPorPomodoro, pomodorosDaMeta, somarPasso } from '../../regras/ajustes';

it('sem nada salvo vale o padrão', () => {
  expect(lerAjustes({})).toEqual(AJUSTES_PADRAO);
});

it('lê o que foi salvo como texto', () => {
  const lidos = lerAjustes({
    [CHAVES.focoMin]: '50', [CHAVES.pausaAutomatica]: 'true', [CHAVES.avisos]: 'false', [CHAVES.corDeDestaque]: 'musgo',
  });
  expect(lidos).toEqual({ ...AJUSTES_PADRAO, focoMin: 50, pausaAutomatica: true, avisos: false, corDeDestaque: 'musgo' });
});

it('valor estragado vira o padrão; fora do limite, o limite', () => {
  const lidos = lerAjustes({
    [CHAVES.focoMin]: '999', [CHAVES.metaHorasDia]: '0', [CHAVES.pausaCurtaMin]: 'abc', [CHAVES.pausaLongaMin]: '7.5',
    [CHAVES.avisos]: 'sim', [CHAVES.corDeDestaque]: 'rosa',
  });
  expect(lidos).toEqual({ ...AJUSTES_PADRAO, focoMin: LIMITES.focoMin.max, metaHorasDia: LIMITES.metaHorasDia.min });
});

it('o passo para nos limites', () => {
  expect([somarPasso('focoMin', 25, 1), somarPasso('focoMin', 90, 1), somarPasso('focoMin', 5, -1)]).toEqual([30, 90, 5]);
});

it('a meta em pomodoros conta foco e pausa, com teto', () => {
  expect([minutosPorPomodoro(AJUSTES_PADRAO), pomodorosDaMeta(AJUSTES_PADRAO)]).toEqual([30, 8]);
  expect(pomodorosDaMeta({ ...AJUSTES_PADRAO, focoMin: 50, pausaCurtaMin: 10 })).toBe(4);
  expect(pomodorosDaMeta({ ...AJUSTES_PADRAO, focoMin: 5, pausaCurtaMin: 1, metaHorasDia: 12 })).toBe(24);
});

it('o som ao terminar vem ligado e lê o que foi salvo', () => {
  expect(AJUSTES_PADRAO.somAoTerminar).toBe(true);
  expect(lerAjustes({ [CHAVES.somAoTerminar]: 'false' }).somAoTerminar).toBe(false);
});

it('notificações e vibração vêm ligadas, leem o que foi salvo e ignoram lixo', () => {
  expect(AJUSTES_PADRAO.notificacoes).toBe(true);
  expect(AJUSTES_PADRAO.vibracao).toBe(true);
  expect(lerAjustes({ [CHAVES.notificacoes]: 'false' }).notificacoes).toBe(false);
  expect(lerAjustes({ [CHAVES.vibracao]: 'false' }).vibracao).toBe(false);
  expect(lerAjustes({ [CHAVES.notificacoes]: 'talvez' }).notificacoes).toBe(true);
});
