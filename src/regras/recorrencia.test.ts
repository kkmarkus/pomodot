import { lerRecorrencia } from './recorrencia';

describe('lerRecorrencia', () => {
  it('lê semanal e mensal válidas', () => {
    expect(lerRecorrencia('{"frequencia":"semanal","dias":[2,4]}')).toEqual({ frequencia: 'semanal', dias: [2, 4] });
    expect(lerRecorrencia('{"frequencia":"mensal","diaDoMes":15}')).toEqual({ frequencia: 'mensal', diaDoMes: 15 });
  });
  it.each([
    null, 'não é json', '{}', '{"frequencia":"semanal","dias":[]}', '{"frequencia":"semanal","dias":[7]}',
    '{"frequencia":"mensal","diaDoMes":32}', '{"frequencia":"anual"}', 'null',
  ])('devolve null para %s', (entrada) => {
    expect(lerRecorrencia(entrada)).toBeNull();
  });
});
