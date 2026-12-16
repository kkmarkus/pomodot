import type { Sessao } from '../../dados/sessoesRepositorio';
import { AJUSTES_PADRAO, type Ajustes } from '../../regras/ajustes';
import { acompanhamentoDoFoco, avisosDeFim, comoMostrarAvisoDeFim } from '../../regras/avisos';

const INICIO = '2026-12-14T10:00:00.000Z';
const ms = (min: number, seg = 0) => Date.parse(INICIO) + (min * 60 + seg) * 1000;
const sessao = (extra: Partial<Sessao> = {}): Sessao => ({
  id: 1, tarefaId: 1, fase: 'foco', estado: 'ativa', inicio: INICIO, fim: null,
  duracaoPlanejadaSeg: 1500, pausadoSeg: 0, pausadoDesde: null, focadoSeg: null, ...extra,
});
const ajustes = (extra: Partial<Ajustes> = {}): Ajustes => ({ ...AJUSTES_PADRAO, ...extra });

describe('avisos de fim de fase', () => {
  it('fim do foco: diz a tarefa, o lugar no ciclo e a pausa que vem', () => {
    expect(avisosDeFim(sessao(), [], ajustes(), ms(10), 'Estudar cálculo')).toEqual([
      { id: 'fimDeFase1', quandoMs: ms(25), titulo: 'Foco concluído', corpo: 'Estudar cálculo · 1 de 4. Pausa de 5 min.', tarefaId: 1, sessaoId: 1, categoria: 'fimDeFoco' },
    ]);
  });

  it('sem o título da tarefa, o texto só diz o lugar no ciclo', () => {
    expect(avisosDeFim(sessao(), [], ajustes(), ms(10))[0].corpo).toBe('1 de 4. Pausa de 5 min.');
  });

  it('o último foco do ciclo é seguido pela pausa longa', () => {
    const anteriores = [1, 2, 3].map((id) => sessao({ id, estado: 'completa' }));
    const quarto = sessao({ id: 4 });
    expect(avisosDeFim(quarto, [...anteriores, quarto], ajustes(), ms(10), 'Estudar')[0].corpo).toBe('Estudar · 4 de 4. Pausa longa de 15 min.');
  });

  it('o fim da pausa diz qual é o próximo foco', () => {
    const foco = sessao({ id: 1, estado: 'completa' });
    const pausa = sessao({ id: 2, fase: 'pausa_curta', duracaoPlanejadaSeg: 300 });
    expect(avisosDeFim(pausa, [foco, pausa], ajustes(), ms(1), 'Estudar cálculo')).toEqual([
      { id: 'fimDeFase1', quandoMs: ms(5), titulo: 'Pausa concluída', corpo: 'Próximo: Estudar cálculo · 2 de 4.', tarefaId: 1, sessaoId: 2, categoria: 'fimDePausa' },
    ]);
  });

  it('depois da pausa longa o ciclo recomeça no 1', () => {
    const focos = [1, 2, 3, 4].map((id) => sessao({ id, estado: 'completa' }));
    const longa = sessao({ id: 5, fase: 'pausa_longa', duracaoPlanejadaSeg: 900 });
    expect(avisosDeFim(longa, [...focos, longa], ajustes(), ms(1), 'Estudar')[0].corpo).toBe('Próximo: Estudar · 1 de 4.');
  });

  it('uma pausa depois de um foco interrompido diz que o próximo foco é o 1', () => {
    const interrompido = sessao({ id: 1, estado: 'interrompida' });
    const pausa = sessao({ id: 2, fase: 'pausa_curta', duracaoPlanejadaSeg: 300 });
    expect(avisosDeFim(pausa, [interrompido, pausa], ajustes(), ms(1), 'Estudar')[0].corpo).toBe('Próximo: Estudar · 1 de 4.');
  });

  it('com pausa automática o fim do foco só leva o botão de encerrar (a pausa já começou)', () => {
    expect(avisosDeFim(sessao(), [], ajustes({ pausaAutomatica: true }), ms(10))[0].categoria).toBe('fimDeFocoAuto');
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

  it('mantém o aviso agendado até o instante e um pouco depois (senão a consulta o cancelaria antes de disparar)', () => {
    expect(avisosDeFim(sessao(), [], ajustes(), ms(25) - 500)).toHaveLength(1);
    expect(avisosDeFim(sessao(), [], ajustes(), ms(25, 1))).toHaveLength(1);
  });

  it('o que já passou há mais de 5 segundos não vale mais', () => {
    expect(avisosDeFim(sessao(), [], ajustes(), ms(25, 6))).toEqual([]);
    expect(avisosDeFim(sessao(), [], ajustes(), ms(26))).toEqual([]);
  });

  it('com pausa automática, avisa o fim do foco e o da pausa que vem depois', () => {
    const avisos = avisosDeFim(sessao(), [], ajustes({ pausaAutomatica: true }), ms(10), 'Estudar');
    expect(avisos.map((a) => [a.id, a.quandoMs, a.titulo, a.categoria])).toEqual([
      ['fimDeFase1', ms(25), 'Foco concluído', 'fimDeFocoAuto'],
      ['fimDeFase2', ms(30), 'Pausa concluída', 'fimDePausa'],
    ]);
    expect(avisos[1].corpo).toBe('Próximo: Estudar · 2 de 4.');
  });

  it('com pausa automática, se o fim do foco já passou, só resta o aviso da pausa', () => {
    const avisos = avisosDeFim(sessao(), [], ajustes({ pausaAutomatica: true }), ms(26));
    expect(avisos.map((a) => [a.id, a.titulo])).toEqual([['fimDeFase1', 'Pausa concluída']]);
  });
});

describe('acompanhamento do foco fora da tela', () => {
  const hhmm = (ms: number) => `${String(new Date(ms).getHours()).padStart(2, '0')}:${String(new Date(ms).getMinutes()).padStart(2, '0')}`;

  it('foco: o título é a tarefa e o texto diz o ciclo e a hora do fim, com o fim para a contagem', () => {
    expect(acompanhamentoDoFoco(sessao(), [], ajustes(), true, 'Estudar cálculo')).toEqual({
      titulo: 'Estudar cálculo',
      corpo: `Foco 1 de 4 · termina às ${hhmm(ms(25))}`,
      fimMs: ms(25),
    });
  });

  it('sem o título da tarefa, o título é genérico', () => {
    expect(acompanhamentoDoFoco(sessao(), [], ajustes(), true)?.titulo).toBe('Foco em andamento');
  });

  it('pausa: o título é a pausa', () => {
    const a = acompanhamentoDoFoco(sessao({ fase: 'pausa_longa', duracaoPlanejadaSeg: 900 }), [], ajustes(), true, 'Estudar');
    expect(a).toEqual({ titulo: 'Pausa longa', corpo: `Termina às ${hhmm(ms(15))}.`, fimMs: ms(15) });
  });

  it('o fim desconta o tempo parado', () => {
    const a = acompanhamentoDoFoco(sessao({ pausadoSeg: 120 }), [], ajustes(), true);
    expect(a?.fimMs).toBe(ms(27));
    expect(a?.corpo).toContain(hhmm(ms(27)));
  });

  it('pausada diz que está pausada, sem contagem', () => {
    const pausada = sessao({ pausadoDesde: new Date(ms(5)).toISOString() });
    expect(acompanhamentoDoFoco(pausada, [], ajustes(), true, 'Estudar')).toEqual({ titulo: 'Estudar · pausado', corpo: 'Toque para voltar ao Foco.', fimMs: null });
    expect(acompanhamentoDoFoco(pausada, [], ajustes(), true)?.titulo).toBe('Foco · pausado');
  });

  it('nada: na tela do Foco, desligado, sem sessão ou encerrada', () => {
    expect(acompanhamentoDoFoco(sessao(), [], ajustes(), false)).toBeNull();
    expect(acompanhamentoDoFoco(sessao(), [], ajustes({ acompanhamento: false }), true)).toBeNull();
    expect(acompanhamentoDoFoco(sessao(), [], ajustes({ notificacoes: false }), true)).toBeNull();
    expect(acompanhamentoDoFoco(null, [], ajustes(), true)).toBeNull();
    expect(acompanhamentoDoFoco(sessao({ estado: 'completa' }), [], ajustes(), true)).toBeNull();
  });
});

describe('como mostrar o aviso de fim com o app aberto', () => {
  it('na tela do Foco não mostra nada: ela mesma avisa', () => {
    expect(comoMostrarAvisoDeFim({ appAberto: true, somDoAppLigado: true, naTelaDoFoco: true })).toBe('silenciar');
  });

  it('em outra tela mostra a notificação em silêncio (o som já tocou)', () => {
    expect(comoMostrarAvisoDeFim({ appAberto: true, somDoAppLigado: true, naTelaDoFoco: false })).toBe('semSom');
  });

  it('em segundo plano, ou com o som do app desligado, é o aviso completo', () => {
    expect(comoMostrarAvisoDeFim({ appAberto: false, somDoAppLigado: true, naTelaDoFoco: false })).toBe('comSom');
    expect(comoMostrarAvisoDeFim({ appAberto: true, somDoAppLigado: false, naTelaDoFoco: true })).toBe('comSom');
    expect(comoMostrarAvisoDeFim({ appAberto: true, somDoAppLigado: false, naTelaDoFoco: false })).toBe('comSom');
  });
});
