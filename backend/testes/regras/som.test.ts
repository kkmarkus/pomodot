import type { Sessao } from '../../dados/sessoesRepositorio';
import { AJUSTES_PADRAO, type Ajustes } from '../../regras/ajustes';
import { aindaVale, esperaAteOFim, proximoSom, TOLERANCIA_MS } from '../../regras/som';

const INICIO = '2026-12-14T10:00:00.000Z';
const ms = (min: number, seg = 0) => Date.parse(INICIO) + (min * 60 + seg) * 1000;
const sessao = (extra: Partial<Sessao> = {}): Sessao => ({
  id: 1, tarefaId: 1, fase: 'foco', estado: 'ativa', inicio: INICIO, fim: null,
  duracaoPlanejadaSeg: 1500, pausadoSeg: 0, pausadoDesde: null, focadoSeg: null, ...extra,
});
const ajustes = (extra: Partial<Ajustes> = {}): Ajustes => ({ ...AJUSTES_PADRAO, ...extra });

describe('próximo som', () => {
  it('é o fim previsto da sessão ativa', () => {
    expect(proximoSom(sessao(), [], ajustes(), ms(10), null)).toBe(ms(25));
  });

  it('desconta o tempo parado: a pausa empurra o fim', () => {
    expect(proximoSom(sessao({ pausadoSeg: 120 }), [], ajustes(), ms(10), null)).toBe(ms(27));
  });

  it('não toca com o ajuste desligado, sem sessão ativa ou com a sessão pausada', () => {
    expect(proximoSom(sessao(), [], ajustes({ somAoTerminar: false }), ms(10), null)).toBeNull();
    expect(proximoSom(null, [], ajustes(), ms(10), null)).toBeNull();
    expect(proximoSom(sessao({ pausadoDesde: new Date(ms(5)).toISOString() }), [], ajustes(), ms(10), null)).toBeNull();
    expect(proximoSom(sessao({ estado: 'completa' }), [], ajustes(), ms(10), null)).toBeNull();
  });

  it('ainda avisa quem voltou logo depois do fim, mas não quem voltou tarde', () => {
    expect(proximoSom(sessao(), [], ajustes(), ms(25) + TOLERANCIA_MS - 1, null)).toBe(ms(25));
    expect(proximoSom(sessao(), [], ajustes(), ms(25) + TOLERANCIA_MS + 1, null)).toBeNull();
  });

  it('não repete o aviso que já tocou', () => {
    expect(proximoSom(sessao(), [], ajustes(), ms(25, 1), ms(25))).toBeNull();
    expect(proximoSom(sessao(), [], ajustes(), ms(25, 1), ms(25) + 400)).toBeNull();
  });
});

describe('com pausa automática', () => {
  const auto = ajustes({ pausaAutomatica: true });

  it('depois do foco vem o fim da pausa, mesmo sem a pausa estar criada', () => {
    expect(proximoSom(sessao(), [sessao()], auto, ms(10), null)).toBe(ms(25));
    expect(proximoSom(sessao(), [sessao()], auto, ms(25, 1), ms(25))).toBe(ms(30)); // pausa curta de 5 min
  });

  it('o quarto foco do ciclo é seguido da pausa longa', () => {
    const feitos = [1, 2, 3].map((id) => sessao({ id: id + 10, estado: 'completa' }));
    const quarto = sessao({ id: 20 });
    expect(proximoSom(quarto, [...feitos, quarto], auto, ms(25, 1), ms(25))).toBe(ms(40)); // 15 min
  });

  it('a pausa não é seguida de nada', () => {
    const pausa = sessao({ fase: 'pausa_curta', duracaoPlanejadaSeg: 300 });
    expect(proximoSom(pausa, [pausa], auto, ms(1), null)).toBe(ms(5));
    expect(proximoSom(pausa, [pausa], auto, ms(5, 1), ms(5))).toBeNull();
  });

  it('sem pausa automática o foco não é seguido de nada', () => {
    expect(proximoSom(sessao(), [sessao()], ajustes(), ms(25, 1), ms(25))).toBeNull();
  });
});

it('espera até o fim e nunca um tempo negativo', () => {
  expect(esperaAteOFim(ms(25), ms(24, 30))).toBe(30_000);
  expect(esperaAteOFim(ms(25), ms(26))).toBe(0);
});

it('só vale tocar até a tolerância depois do fim', () => {
  expect(aindaVale(ms(25), ms(25) + TOLERANCIA_MS)).toBe(true);
  expect(aindaVale(ms(25), ms(25) + TOLERANCIA_MS + 1)).toBe(false);
});
