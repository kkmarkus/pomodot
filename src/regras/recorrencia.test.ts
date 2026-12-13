import { lerRecorrencia, proximaOcorrencia } from './recorrencia';

describe('lerRecorrencia', () => {
  it('lê semanal e mensal válidas', () => {
    expect(lerRecorrencia('{"frequencia":"semanal","dias":[2,4]}')).toEqual({ frequencia: 'semanal', dias: [2, 4] });
    expect(lerRecorrencia('{"frequencia":"mensal","diaDoMes":15}')).toEqual({ frequencia: 'mensal', diaDoMes: 15 });
  });
  it('lê "enésimo dia da semana do mês" válido e recusa o inválido', () => {
    expect(lerRecorrencia('{"frequencia":"nesimo","n":-1,"dia":5}')).toEqual({ frequencia: 'nesimo', n: -1, dia: 5 });
    expect(lerRecorrencia('{"frequencia":"nesimo","n":0,"dia":5}')).toBeNull();
    expect(lerRecorrencia('{"frequencia":"nesimo","n":6,"dia":5}')).toBeNull();
    expect(lerRecorrencia('{"frequencia":"nesimo","n":1,"dia":7}')).toBeNull();
  });
  it.each([
    null, 'não é json', '{}', '{"frequencia":"semanal","dias":[]}', '{"frequencia":"semanal","dias":[7]}',
    '{"frequencia":"mensal","diaDoMes":32}', '{"frequencia":"anual"}', 'null',
  ])('devolve null para %s', (entrada) => {
    expect(lerRecorrencia(entrada)).toBeNull();
  });
});

describe('proximaOcorrencia', () => {
  // Terça, 11/08/2026
  const terca = { ano: 2026, mes: 8, dia: 11 };

  it('semanal: o dia mais próximo entre os marcados, hoje incluído', () => {
    expect(proximaOcorrencia({ frequencia: 'semanal', dias: [2, 4] }, terca)).toEqual(terca);
    expect(proximaOcorrencia({ frequencia: 'semanal', dias: [1, 3] }, terca)).toEqual({ ano: 2026, mes: 8, dia: 12 });
    expect(proximaOcorrencia({ frequencia: 'semanal', dias: [1] }, terca)).toEqual({ ano: 2026, mes: 8, dia: 17 });
  });

  it('mensal: este mês se ainda não passou, senão o próximo; pula mês sem o dia', () => {
    expect(proximaOcorrencia({ frequencia: 'mensal', diaDoMes: 20 }, terca)).toEqual({ ano: 2026, mes: 8, dia: 20 });
    expect(proximaOcorrencia({ frequencia: 'mensal', diaDoMes: 5 }, terca)).toEqual({ ano: 2026, mes: 9, dia: 5 });
    expect(proximaOcorrencia({ frequencia: 'mensal', diaDoMes: 31 }, { ano: 2026, mes: 4, dia: 10 })).toEqual({ ano: 2026, mes: 5, dia: 31 });
  });

  it('nesimo: este mês se ainda não passou, senão o próximo; 5ª ocorrência inexistente é pulada', () => {
    const r = (n: number, dia: number) => proximaOcorrencia({ frequencia: 'nesimo', n, dia }, terca);
    expect(r(2, 2)).toEqual({ ano: 2026, mes: 8, dia: 11 }); // 2ª terça: hoje
    expect(r(-1, 5)).toEqual({ ano: 2026, mes: 8, dia: 28 }); // última sexta
    expect(r(1, 1)).toEqual({ ano: 2026, mes: 9, dia: 7 }); // 1ª segunda de agosto (03/08) já passou
    expect(r(5, 1)).toEqual({ ano: 2026, mes: 8, dia: 31 }); // agosto tem 5 segundas
    // Setembro e outubro só têm 4: a próxima 5ª segunda é 30/11.
    expect(proximaOcorrencia({ frequencia: 'nesimo', n: 5, dia: 1 }, { ano: 2026, mes: 9, dia: 1 })).toEqual({ ano: 2026, mes: 11, dia: 30 });
  });
});
