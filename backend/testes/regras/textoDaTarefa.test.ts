import { interpretar } from '../../regras/parser';
import type { Recorrencia } from '../../regras/recorrencia';
import { escreverNoTexto, type Mudanca } from '../../regras/textoDaTarefa';

const AGORA = new Date(2026, 11, 13, 10, 0); // domingo 13/12/2026, 10:00
const ler = (texto: string) => interpretar(texto, AGORA).tarefas[0];
const escrever = (texto: string, mudanca: Mudanca) => escreverNoTexto(texto, ler(texto), mudanca, AGORA);
const toda = (...dias: number[]): Recorrencia => ({ frequencia: 'semanal', dias });

describe('data', () => {
  it('troca, insere e tira', () => {
    expect(escrever('estudar amanhã às 19h', { data: '2026-12-20' })).toBe('estudar 20/12 às 19h');
    expect(escrever('estudar', { data: '2026-12-14' })).toBe('estudar amanhã');
    expect(escrever('estudar', { data: '2026-12-13' })).toBe('estudar hoje');
    expect(escrever('estudar amanhã 19h', { data: null })).toBe('estudar');
    expect(escrever('estudar toda terça 19h', { data: null })).toBe('estudar');
  });

  it('só mexe na linha da tarefa', () => {
    expect(escrever('\n- pagar luz sexta', { data: '2026-12-21' })).toBe('\n- pagar luz 21/12');
  });

  it('numa repetição, a data escolhida é o começo', () => {
    expect(escrever('estudar toda terça', { data: '2026-12-21' })).toBe('estudar toda terça a partir de 21/12');
  });
});

describe('hora', () => {
  it('troca, insere e tira sem mudar o dia', () => {
    expect(escrever('estudar amanhã às 19h', { hora: '07:30' })).toBe('estudar amanhã às 07:30');
    expect(escrever('estudar', { hora: '19:00' })).toBe('estudar às 19:00');
    expect(escrever('estudar amanhã 19h', { hora: null })).toBe('estudar amanhã');
    expect(escrever('estudar 19h', { hora: null })).toBe('estudar hoje');
    expect(escrever('estudar amanhã às 8 à noite', { hora: '21:00' })).toBe('estudar amanhã às 21:00');
  });

  it('hora que já passou vai para amanhã', () => {
    const novo = escrever('estudar', { hora: '08:00' })!;
    expect(novo).toBe('estudar amanhã às 08:00'); // escrito por extenso, sem criar aviso
  });

  it('de madrugada continua sendo hora, não duração', () => {
    for (const hora of ['00:00', '01:05', '05:55', '06:00', '06:30']) {
      const lida = ler(escrever('estudar amanhã', { hora })!);
      expect([lida.prazoHora, lida.estimativa]).toEqual([hora, null]);
    }
  });

  it('com data inválida a hora fica escrita e o aviso continua', () => {
    const novo = escrever('pagar 31/04', { hora: '19:00' })!;
    expect(novo).toBe('pagar 31/04 às 19:00');
    expect(ler(novo).avisos[0].codigo).toBe('data_invalida');
    expect(ler(escrever(novo, { data: '2026-12-30' })!)).toMatchObject({ prazoData: '2026-12-30', prazoHora: '19:00' });
  });

  it('troca uma hora que não existe', () => {
    expect(escrever('estudar amanhã às 25:00', { hora: '09:00' })).toBe('estudar amanhã às 09:00');
  });
});

describe('repetição', () => {
  const todas: Recorrencia[] = [
    ...Array.from({ length: 127 }, (_, i) => toda(...[0, 1, 2, 3, 4, 5, 6].filter((d) => (i + 1) & (1 << d)))),
    ...Array.from({ length: 31 }, (_, i): Recorrencia => ({ frequencia: 'mensal', diaDoMes: i + 1 })),
    ...[1, 2, 3, 4, -1].flatMap((n) => [0, 1, 2, 3, 4, 5, 6].map((dia): Recorrencia => ({ frequencia: 'nesimo', n, dia }))),
  ];

  it.each(['estudar', 'estudar 20/12 às 19h', 'estudar toda sexta às 8h'])(
    'toda repetição possível é escrita e relida: %s',
    (texto) => {
      for (const recorrencia of todas) {
        const novo = escrever(texto, { recorrencia });
        expect([recorrencia, novo && ler(novo).recorrencia]).toEqual([recorrencia, recorrencia]);
      }
    },
  );

  it('trocar a repetição mantém o começo que a pessoa escreveu', () => {
    const novo = escrever('estudar toda terça a partir de 21/12', { recorrencia: toda(3) })!;
    expect(novo).toBe('estudar toda quarta a partir de 21/12');
    expect(ler(novo).prazoData).toBe('2026-12-23');
  });

  it('tirar mantém o dia que o card mostrava', () => {
    const novo = escrever('estudar toda terça 19h', { recorrencia: null })!;
    expect(ler(novo)).toMatchObject({ prazoData: '2026-12-15', prazoHora: '19:00', recorrencia: null });
  });
});

describe('usar a sugestão do aviso', () => {
  const usar = (texto: string) => {
    const s = ler(texto).avisos[0].sugestao!;
    return escrever(texto, { data: s.prazoData, ...(s.prazoHora && { hora: s.prazoHora }) })!;
  };

  it('escreve a data sugerida no lugar da que estava', () => {
    expect(ler(usar('pagar 31/04')).prazoData).toBe('2027-04-30');
    expect(ler(usar('ligar hoje 8h'))).toMatchObject({ prazoData: '2026-12-14', prazoHora: '08:00', avisos: [] });
    expect(ler(usar('viajar de 20/12 a 15/12')).avisos).toEqual([]);
    expect(ler(usar('ligar 8h')).prazoData).toBe('2026-12-13');
    expect(ler(usar('estudar toda terça a partir de 31/04')).prazoData).toBe('2027-05-04');
  });
});
