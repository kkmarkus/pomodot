import type { Sessao } from '../dados/sessoesRepositorio';
import {
  decorridoSeg, encerrar, focosNoCiclo, formatarTempo, pausar, posicaoNoCiclo, proximaPausa, restanteSeg, retomar, venceu,
} from './pomodoro';

const INICIO = '2026-12-14T10:00:00.000Z';
const em = (min: number, seg = 0) => new Date(Date.parse(INICIO) + (min * 60 + seg) * 1000);
const sessao = (extra: Partial<Sessao> = {}): Sessao => ({
  id: 1, tarefaId: 1, fase: 'foco', estado: 'ativa', inicio: INICIO, fim: null,
  duracaoPlanejadaSeg: 1500, pausadoSeg: 0, pausadoDesde: null, focadoSeg: null, ...extra,
});

describe('tempo restante', () => {
  it('sai do horário de início', () => {
    expect(restanteSeg(sessao(), em(10))).toBe(900);
  });

  it('não anda enquanto está pausada e desconta a pausa depois de retomar', () => {
    const pausada = pausar(sessao(), em(5));
    expect(restanteSeg(pausada, em(60))).toBe(1200);
    const solta = retomar(pausada, em(8));
    expect(solta).toMatchObject({ pausadoSeg: 180, pausadoDesde: null });
    expect(restanteSeg(solta, em(10))).toBe(1080);
  });

  it('fica entre 0 e a duração quando o relógio muda', () => {
    expect(restanteSeg(sessao(), em(-30))).toBe(1500);
    expect(restanteSeg(sessao(), em(600))).toBe(0);
  });

  it('só vence se não estiver pausada', () => {
    expect(venceu(sessao(), em(25))).toBe(true);
    expect(venceu(sessao(), em(24, 59))).toBe(false);
    expect(venceu(pausar(sessao(), em(5)), em(600))).toBe(false);
  });
});

describe('encerrar', () => {
  it('é completa a partir de 80% do tempo', () => {
    expect(encerrar(sessao(), em(20))).toMatchObject({ estado: 'completa', focadoSeg: 1200, fim: em(20).toISOString() });
    expect(encerrar(sessao(), em(19, 59))).toMatchObject({ estado: 'interrompida', focadoSeg: 1199 });
  });

  it('com o app fechado, o fim é a hora em que o tempo acabou', () => {
    expect(encerrar(sessao({ pausadoSeg: 60 }), em(90))).toMatchObject({
      estado: 'completa', focadoSeg: 1500, fim: em(26).toISOString(),
    });
  });

  it('encerrando em pausa, não conta a pausa como foco', () => {
    const fechada = encerrar(pausar(sessao(), em(5)), em(40));
    expect(fechada).toMatchObject({ focadoSeg: 300, pausadoDesde: null, pausadoSeg: 2100, fim: em(40).toISOString() });
    expect(decorridoSeg(fechada, em(99))).toBe(300);
  });
});

describe('ciclo', () => {
  const foco = (id: number, estado: Sessao['estado'] = 'completa') => sessao({ id, estado });
  const longa = (id: number) => sessao({ id, fase: 'pausa_longa', estado: 'completa' });

  it('só foco completo avança, e a pausa longa zera', () => {
    expect(focosNoCiclo([foco(1), foco(2, 'interrompida'), foco(3)])).toBe(2);
    expect(focosNoCiclo([foco(1), foco(2), longa(3), foco(4)])).toBe(1);
  });

  it('a quarta pausa é a longa, e continua sendo até ser feita', () => {
    const tres = [foco(1), foco(2), foco(3)];
    expect(proximaPausa(tres)).toBe('pausa_curta');
    expect(proximaPausa([...tres, foco(4)])).toBe('pausa_longa');
    expect(proximaPausa([...tres, foco(4), foco(5)])).toBe('pausa_longa');
  });

  it('numera o foco e a pausa dele igual', () => {
    const doDia = [foco(1), foco(2, 'ativa')];
    expect(posicaoNoCiclo(doDia, doDia[1])).toBe(2);
    const comPausa = [foco(1), foco(2), sessao({ id: 3, fase: 'pausa_curta' })];
    expect(posicaoNoCiclo(comPausa, comPausa[2])).toBe(2);
    const quatro = [foco(1), foco(2), foco(3), foco(4), longa(5)];
    expect(posicaoNoCiclo(quatro, quatro[4])).toBe(4);
  });
});

it('formata o tempo arredondando para cima', () => {
  expect([formatarTempo(1500), formatarTempo(59.2), formatarTempo(0)]).toEqual(['25:00', '01:00', '00:00']);
});
