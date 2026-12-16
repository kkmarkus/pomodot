import { extrairHora } from '../../../regras/parser/hora';
import { normalizar } from '../../../regras/parser/normalizacao';

const ler = (texto: string) => {
  const r = extrairHora(normalizar(texto), []);
  if (!r) return null;
  return r.invalida ? 'invalida' : `${r.hora}:${r.minuto}`;
};

describe('extrairHora', () => {
  it.each([
    ['reunião 14h30', '14:30'],
    ['reunião 14:30', '14:30'],
    ['às 9h', '9:0'],
    ['19h', '19:0'],
    ['19hr', '19:0'],
    ['19hrs', '19:0'],
    ['19hs', '19:0'],
    ['0h00', '0:0'],
    ['23h59', '23:59'],
    ['às 14 horas', '14:0'],
    ['14 horas e 30 minutos', '14:30'],
  ])('formato %s', (texto, esperado) => expect(ler(texto)).toBe(esperado));

  it.each([
    ['às 3', '15:0'], // 1 a 6 sem período: tarde
    ['às 6', '18:0'],
    ['às 7', '7:0'], // 7 em diante fica como está
    ['às 12', '12:0'],
    ['às 15', '15:0'],
    ['às 3h', '3:0'], // "h" explícito não sofre a regra
  ])('"às N" sem período: %s', (texto, esperado) => expect(ler(texto)).toBe(esperado));

  it.each([
    ['3 da tarde', '15:0'],
    ['3 da manhã', '3:0'],
    ['7 da noite', '19:0'],
    ['12 da noite', '0:0'],
    ['9h30 da noite', '21:30'],
    ['11 da manhã', '11:0'],
    ['meio-dia', '12:0'],
    ['meio dia', '12:0'],
    ['meia-noite', '0:0'],
  ])('período e palavras: %s', (texto, esperado) => expect(ler(texto)).toBe(esperado));

  it.each([
    ['amanhã de manhã', '9:0'],
    ['hoje à tarde', '15:0'],
    ['hoje à noite', '20:0'],
    ['pela manhã', '9:0'],
    ['hoje à noite às 8', '20:0'], // o período vale para a hora solta
    ['à tarde às 3', '15:0'],
  ])('período sem hora: %s', (texto, esperado) => expect(ler(texto)).toBe(esperado));

  it('rejeita o que não é horário sem inventar um', () => {
    expect(ler('35h')).toBeNull(); // só um número
    expect(ler('estudar 3 horas')).toBeNull(); // duração, não horário
    expect(ler('café da manhã com a equipe')).toBeNull();
    expect(ler('reunião amanhã')).toBeNull();
  });

  it.each(['14h99', '14h60', '24h00', '25:00', '14:99', '25 da tarde'])('%s é hora inválida (avisa)', (texto) => {
    expect(ler(texto)).toBe('invalida');
  });

  it('ignora trechos já reconhecidos por outra etapa', () => {
    const n = normalizar('todo dia 15 às 9h');
    expect(extrairHora(n, [{ inicio: 0, fim: 10 }])).toMatchObject({ hora: 9 });
  });
});
